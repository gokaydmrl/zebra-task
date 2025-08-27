import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService) {}

  issueToken(
    userId: string,
    tenant?: string,
    role: 'admin' | 'tenant' = 'tenant',
  ) {
    return this.jwt.sign({ sub: userId, tenant, role });
  }
}
