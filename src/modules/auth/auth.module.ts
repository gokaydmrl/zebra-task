import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { AuthService } from './auth.service';

@Module({
  imports: [
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_SECRET') ||
          'SECRET_KEY_SECRET_KEY_SECRET_KEY',
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRATION') || '15m',
          //           issuer: config.get<string>('JWT_ISSUER') || 'project-zebra',
          //           audience:
          // config.get<string>('JWT_AUDIENCE') || 'project-zebra-clients',
        },
      }),
    }),
  ],
  providers: [JwtStrategy, AuthService],
  exports: [PassportModule, JwtModule, AuthService],
})
export class AuthModule {}
