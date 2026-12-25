import { JwtService } from "@nestjs/jwt";

import UserSessionModel from "@/models/user/UserSession.entity";

import { Rotation, ROTATION_GRACE_MS, SessionService } from "./session.service";

type Row = {
  id: string;
  tokenHash: string;
  previousTokenHash?: string;
  rotatedAt?: Date;
  expiresAt: Date;
};

/** The session table in memory, with the condition of the atomic update. */
function fakeModel() {
  const rows = new Map<string, Row>();
  return {
    rows,
    create: jest.fn(async (row: Row) => void rows.set(row.id, { ...row })),
    findByPk: jest.fn(async (id: string) => rows.get(id) ?? null),
    destroy: jest.fn(async ({ where }: { where: { id?: string } }) => {
      if (where.id) rows.delete(where.id);
    }),
    update: jest.fn(
      async (values: Partial<Row>, { where }: { where: { id: string; tokenHash: string } }) => {
        const row = rows.get(where.id);
        if (!row || row.tokenHash !== where.tokenHash) return [0];
        Object.assign(row, values);
        return [1];
      }
    ),
  };
}

describe("SessionService", () => {
  const jwt = new JwtService({ secret: "test" });
  const sign = (iat: number) =>
    jwt.sign({ sub: { id: "3f2b8c1e-1111-4222-8333-444455556666" }, type: "refresh", iat });
  const [first, second, third] = [sign(1), sign(2), sign(3)];
  const now = new Date("2026-01-01T00:00:00Z");
  const expiry = new Date("2026-02-01T00:00:00Z");

  let model: ReturnType<typeof fakeModel>;
  let service: SessionService;

  beforeEach(async () => {
    model = fakeModel();
    service = new SessionService(model as unknown as typeof UserSessionModel);
    await service.open("s", "user", first, expiry);
  });

  it("stores no usable token", () => {
    expect(model.rows.get("s")!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("replaces the current token", async () => {
    expect(await service.rotate("s", first, second, expiry, now)).toBe(Rotation.ROTATED);
    expect(await service.rotate("s", second, third, expiry, now)).toBe(Rotation.ROTATED);
  });

  it("accepts the replaced token for a moment, without replacing the new one", async () => {
    await service.rotate("s", first, second, expiry, now);

    const soon = new Date(now.getTime() + ROTATION_GRACE_MS);
    expect(await service.rotate("s", first, third, expiry, soon)).toBe(Rotation.CONCURRENT);
    expect(await service.rotate("s", second, third, expiry, soon)).toBe(Rotation.ROTATED);
  });

  it("closes the session when an old token is used again", async () => {
    await service.rotate("s", first, second, expiry, now);

    const later = new Date(now.getTime() + ROTATION_GRACE_MS + 1);
    expect(await service.rotate("s", first, third, expiry, later)).toBe(Rotation.REFUSED);
    expect(await service.rotate("s", second, third, expiry, later)).toBe(Rotation.REFUSED);
  });

  it("keeps the other sessions when one is closed", async () => {
    await service.open("other", "user", second, expiry);
    await service.close("s");

    expect(await service.rotate("s", first, third, expiry, now)).toBe(Rotation.REFUSED);
    expect(await service.rotate("other", second, third, expiry, now)).toBe(Rotation.ROTATED);
  });
});
