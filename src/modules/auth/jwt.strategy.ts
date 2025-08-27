import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

export type JwtPayload = {
  userId: string;
  tenant?: string;
  role?: 'admin' | 'tenant';
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        config.get<string>('JWT_SECRET') || 'SECRET_KEY_SECRET_KEY_SECRET_KEY',
      // issuer: config.get<string>('JWT_ISSUER') || 'project-zebra',
      // audience: config.get<string>('JWT_AUDIENCE') || 'project-zebra-clients',
    });
  }

  validate(payload: JwtPayload) {
    return payload;
  }
}
