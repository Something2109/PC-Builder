import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import * as API from "@pc-builder/shared/API";
import { UniqueConstraintError, ValidationError } from "sequelize";
import { ZodError } from "zod";

/**
 * Detects a ZodError by shape rather than `instanceof`, since the backend and the
 * shared package may each resolve their own copy of zod.
 */
function isZodError(err: unknown): err is ZodError {
  return (
    err instanceof Error &&
    err.name === "ZodError" &&
    Array.isArray((err as Partial<ZodError>).issues)
  );
}

/**
 * Global exception filter that maps known library errors to proper HTTP responses:
 * - ZodError (e.g. query parsing outside a pipe) → 400 with field error mapping.
 * - Sequelize UniqueConstraintError → 409.
 * - Sequelize ValidationError → 400.
 *
 * Everything else falls through to Nest's default handling: HttpExceptions keep their
 * status and unknown errors become a generic 500 without leaking internal messages.
 */
@Catch()
export class AppExceptionFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    super.catch(this.translate(exception), host);
  }

  private translate(exception: unknown): unknown {
    if (exception instanceof HttpException) return exception;

    if (isZodError(exception)) {
      return new BadRequestException(API.toError(exception.issues));
    }

    if (exception instanceof UniqueConstraintError) {
      const fields = Object.keys(exception.fields ?? {});
      return new ConflictException(
        fields.length > 0 ? `Duplicate value for: ${fields.join(", ")}` : "Duplicate value"
      );
    }

    if (exception instanceof ValidationError) {
      return new BadRequestException(exception.errors.map((e) => e.message));
    }

    // Unknown errors: BaseExceptionFilter logs them and replies with a generic 500.
    return exception;
  }
}
