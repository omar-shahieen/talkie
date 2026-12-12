import { Controller, Get, Res, UseGuards } from '@nestjs/common';
import { PrometheusController } from '@willsoto/nestjs-prometheus';
import type { Response } from 'express';
import { Public } from '../../auth/decorators/public.decorator';
import { MetricsTokenGuard } from './metrics-token.guard';

/**
 * Exposes Prometheus metrics at /metrics, protected by a static bearer token.
 */
@Public()
@UseGuards(MetricsTokenGuard)
@Controller()
export class MetricsController extends PrometheusController {
  @Get()
  async index(@Res() response: Response): Promise<string> {
    const metrics = await super.index(response);
    response.send(metrics);
    return metrics;
  }
}
