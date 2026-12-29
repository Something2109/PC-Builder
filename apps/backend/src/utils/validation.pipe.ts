import { BadRequestException, Logger, StandardSchemaValidationPipe } from "@nestjs/common";
import * as API from "@pc-builder/shared/API";

const logger = new Logger("Validation");

/**
 * The global pipe which checks the values given with a schema, as in `@Body({ schema })`.
 * The handler gets what the schema returns. The others are left as they are.
 */
export const validationPipe = new StandardSchemaValidationPipe({
  exceptionFactory(issues) {
    // Every schema is one of zod, which gives its own issues
    const zodIssues = issues as Parameters<typeof API.toError>[0];

    // A client error: log the failed fields only, not as a server error
    logger.debug(
      `Validation failed: ${zodIssues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ")}`
    );

    return new BadRequestException(API.toError(zodIssues));
  },
});
