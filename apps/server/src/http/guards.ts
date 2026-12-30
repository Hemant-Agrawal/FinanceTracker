import {
  createParamDecorator,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { fromNodeHeaders } from 'better-auth/node';
import type { Request } from 'express';
import type { Auth } from '@/auth';
import type { Config } from '@/config';
import type { Actor } from '@/core/actor';
import { addressOf, wrongOrigin } from '@/http/address';
import { AUTH, CONFIG } from '@/http/tokens';

type SignedInRequest = Request & { actor?: Actor; sessionId?: string };

const PUBLIC = 'public';
/** Opens a route to people who are not logged in. Every other route needs a session. */
export const Public = () => SetMetadata(PUBLIC, true);

const EARLY = 'early';
/** Also open to someone who still has the password an admin gave them. */
export const BeforeOwnPassword = () => SetMetadata(EARLY, true);

export const CurrentActor = createParamDecorator((_: unknown, context: ExecutionContext): Actor => {
  const { actor } = context.switchToHttp().getRequest<SignedInRequest>();
  if (!actor) throw new UnauthorizedException('Log in first.');
  return actor;
});

/** The login on this one device. */
export const CurrentSession = createParamDecorator((_: unknown, context: ExecutionContext): string => {
  const { sessionId } = context.switchToHttp().getRequest<SignedInRequest>();
  if (!sessionId) throw new UnauthorizedException('Log in first.');
  return sessionId;
});

/** For links back into the app, such as an invite. */
export const OpenedAt = createParamDecorator((_: unknown, context: ExecutionContext): string => {
  const request = context.switchToHttp().getRequest<Request>();
  return addressOf(request.app.get('config') as Config, request.headers.host);
});

/** Refuses changes sent by a page on another site. */
@Injectable()
export class SameOriginGuard implements CanActivate {
  constructor(@Inject(CONFIG) private readonly config: Config) {}

  canActivate(context: ExecutionContext): boolean {
    const problem = wrongOrigin(this.config, context.switchToHttp().getRequest<Request>());
    if (problem) throw new ForbiddenException(problem);
    return true;
  }
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(Reflector) private readonly reflector: Reflector
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, [context.getHandler(), context.getClass()])) return true;
    const request = context.switchToHttp().getRequest<SignedInRequest>();
    const session = await this.auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    if (!session || session.user.blockedAt) throw new UnauthorizedException('Log in first.');
    const targets = [context.getHandler(), context.getClass()];
    if (session.user.mustChangePassword && !this.reflector.getAllAndOverride<boolean>(EARLY, targets)) {
      throw new ForbiddenException('Choose your own password first.');
    }
    request.actor = { userId: session.user.id, via: 'app' };
    request.sessionId = session.session.id;
    return true;
  }
}
