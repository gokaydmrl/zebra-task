import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export enum EnvDto {
  development = 'development',
  staging = 'staging',
  production = 'production',
}

export class GetFeaturesQueryDto {
  @ApiPropertyOptional({ example: 'zebra' })
  @IsString()
  tenant: string;

  @ApiPropertyOptional({ enum: EnvDto, example: EnvDto.production })
  @IsEnum(EnvDto)
  env!: EnvDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  feature?: string;

  @ApiPropertyOptional({ description: 'Filter by enabled state' })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) =>
    value === 'true' || value === true
      ? true
      : value === 'false' || value === false
        ? false
        : undefined,
  )
  enabled?: boolean;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 10;
}
