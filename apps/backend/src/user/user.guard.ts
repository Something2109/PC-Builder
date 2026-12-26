import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Session, Tokens } from "@pc-builder/shared/API";
import { Roles } from "@pc-builder/shared/user";

/**
 * Only let a user access their own account, and an admin any account.
 * The routes without a username are not concerned.
 */
@Injectable()
export class UsernameAuthorizationGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const username = request.params.username;

    if (!username) return true;

    const session = request.session as Session | undefined;

    if (session?.type !== Tokens.ACCESS)
      throw new UnauthorizedException("You must login to do this function");

    if (session.sub.role !== Roles.ADMIN && session.sub.username !== username)
      throw new ForbiddenException("You cannot access the account of another user");

    return true;
  }
}
