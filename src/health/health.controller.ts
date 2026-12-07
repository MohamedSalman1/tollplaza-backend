import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { DB_CONNECTION } from '@app/entities/constants/constants';

/**
 * GET /api/v1/health: public (no JWT), used as Render's healthCheckPath.
 * Returns 503 when the database can't be reached, so Render doesn't route
 * traffic to a new deploy that can't talk to the DB.
 */
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(
    @InjectConnection(DB_CONNECTION) private readonly sequelize: Sequelize,
  ) {}

  @Get()
  async check() {
    try {
      await this.sequelize.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException({ status: 'error', db: 'down' });
    }
    return { status: 'ok', db: 'up' };
  }
}
