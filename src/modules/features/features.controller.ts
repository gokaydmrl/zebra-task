import {
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FeatureService } from './features.service';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { JwtAuthGuard } from '../auth/jwt.guard';
import type { JwtPayload } from '../auth/jwt.strategy';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { GetFeaturesQueryDto } from './dto/get-features.dto';
import { UpsertFeatureDto } from './dto/upsert-feature.dto';
import { DeleteFeatureDto } from './dto/upsert-feature.dto';
import type { Request } from 'express';
@ApiTags('features')
@ApiBearerAuth()
//@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('features')
export class FeatureController {
  constructor(private readonly featureService: FeatureService) {}
  @Get()
  //@Roles('admin')
  @ApiOperation({ summary: 'Fetch feature flags for tenant/env' })
  @ApiOkResponse({ description: 'Feature flags with pagination' })
  list(@Query() query: GetFeaturesQueryDto) {
    return this.featureService.getFeatures(query);
  }

  @Get('test')
  test() {
    return this.featureService.getTest();
  }

  @Get('data')
  data() {
    return this.featureService.getData();
  }

  @Post('upsert')
  @Roles('admin')
  @ApiOperation({ summary: 'Create or update a feature flag' })
  @ApiResponse({ status: 200, description: 'Created or updated feature flag' })
  async upsert(
    @Req() req: Request & { user?: JwtPayload },
    @Body() body: UpsertFeatureDto,
  ) {
    const actor = req.user?.userId ?? 'unknown';
    return this.featureService.upsertFeatureFlag(actor, body);
  }

  @Delete()
  @Roles('admin')
  @ApiOperation({ summary: 'Delete a feature flag' })
  @ApiResponse({ status: 200, description: 'Deleted successfully' })
  async remove(
    @Req() req: Request & { user?: JwtPayload },
    @Query() query: DeleteFeatureDto,
  ) {
    const actor = req.user?.userId ?? 'unknown';
    return this.featureService.deleteFlag(actor, query);
  }
}
