import { JwtStrategy } from './jwt.strategy';
import { ConfigService } from '@nestjs/config';

describe('JwtStrategy', () => {
  it('validate returns payload', () => {
    const cfg = {
      get: (k: string) => {
        if (k === 'JWT_SECRET') return 'secretsecretsecret';
        if (k === 'JWT_ISSUER') return 'iss';
        if (k === 'JWT_AUDIENCE') return 'aud';
        return undefined;
      },
    } as unknown as ConfigService;
    const strategy = new JwtStrategy(cfg);
    const payload = strategy.validate({
      sub: 'u1',
      tenant: 'zebra',
      role: 'tenant',
    });
    expect(payload.sub).toBe('u1');
    expect(payload.tenant).toBe('zebra');
    expect(payload.role).toBe('tenant');
  });
});
