import { Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/sequelize";
import { createHash } from "node:crypto";
import { Op, Transaction } from "sequelize";

import UserSessionModel from "@/models/user/UserSession.entity";

/**
 * How long the replaced refresh token is still recognized. Requests sent together all carry
 * the same token: the first one replaces it, and the others must not look like a theft.
 */
export const ROTATION_GRACE_MS = 30_000;

export enum Rotation {
  /** The token was the current one, and is replaced by the new one. */
  ROTATED = "rotated",
  /** The token was replaced a moment ago by a concurrent request. */
  CONCURRENT = "concurrent",
  /** The session does not exist, is over, or was closed because an old token was used again. */
  REFUSED = "refused",
}

/**
 * A plain SHA-256 is enough for a signed random token. bcrypt is not usable here: it only
 * reads the first 72 bytes, which are the same in every token of a user.
 */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Stores the signed in devices of the users. */
@Injectable()
export class SessionService {
  constructor(
    @InjectModel(UserSessionModel)
    private readonly sessionModel: typeof UserSessionModel
  ) {}

  async open(id: string, userId: string, token: string, expiresAt: Date) {
    await this.sessionModel.destroy({ where: { userId, expiresAt: { [Op.lt]: new Date() } } });
    await this.sessionModel.create({ id, userId, tokenHash: hashToken(token), expiresAt });
  }

  async rotate(
    id: string,
    token: string,
    newToken: string,
    expiresAt: Date,
    now = new Date()
  ): Promise<Rotation> {
    const tokenHash = hashToken(token);

    // One statement, so that only one of the concurrent requests replaces the token.
    const [updated] = await this.sessionModel.update(
      {
        tokenHash: hashToken(newToken),
        previousTokenHash: tokenHash,
        rotatedAt: now,
        expiresAt,
      },
      { where: { id, tokenHash, expiresAt: { [Op.gt]: now } } }
    );
    if (updated > 0) return Rotation.ROTATED;

    const session = await this.sessionModel.findByPk(id);
    if (!session) return Rotation.REFUSED;

    if (
      session.expiresAt > now &&
      session.previousTokenHash === tokenHash &&
      session.rotatedAt &&
      now.getTime() - session.rotatedAt.getTime() <= ROTATION_GRACE_MS
    ) {
      return Rotation.CONCURRENT;
    }

    // Expired, or an old token used again: it may be stolen, so nobody keeps the session.
    await this.close(id);
    return Rotation.REFUSED;
  }

  /** Whether the session belongs to the user and is not over. */
  async isOpen(id: string, userId: string) {
    const where = { id, userId, expiresAt: { [Op.gt]: new Date() } };
    return (await this.sessionModel.count({ where })) > 0;
  }

  /** Close every session of the user but the given one. */
  async closeOthers(id: string, userId: string, transaction: Transaction) {
    await this.sessionModel.destroy({ where: { userId, id: { [Op.ne]: id } }, transaction });
  }

  async close(id: string) {
    await this.sessionModel.destroy({ where: { id } });
  }
}
