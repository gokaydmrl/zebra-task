import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsString, Max, Min } from 'class-validator';
import { EnvDto } from './get-features.dto';
import { Transform, Type } from 'class-transformer';

export enum StrategyDto {
  BOOLEAN = 'BOOLEAN',
  PERCENTAGE_ROLLOUT = 'PERCENTAGE_ROLLOUT',
  USER_TARGETING = 'USER_TARGETING',
}

export class UpsertFeatureDto {
  @ApiProperty()
  @IsString()
  tenant!: string;

  @ApiProperty()
  @IsString()
  feature!: string;

  @ApiProperty({ enum: EnvDto })
  @IsEnum(EnvDto)
  env!: EnvDto;

  @ApiProperty({ enum: StrategyDto })
  @IsEnum(StrategyDto)
  strategy!: StrategyDto;

  @ApiProperty({ default: false })
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true)
  enabled!: boolean;

  @ApiProperty({ default: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  rolloutPercentage!: number;
}

export class DeleteFeatureDto {
  @ApiProperty()
  @IsString()
  tenant!: string;

  @ApiProperty()
  @IsString()
  feature!: string;

  @ApiProperty({ enum: EnvDto })
  @IsEnum(EnvDto)
  env!: EnvDto;
}
