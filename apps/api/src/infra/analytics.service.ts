import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';

/**
 * First-party product analytics for the MVP metrics (build prompt Part 2.1). No third-party trackers,
 * no personal data in properties: only ids and categories.
 */
@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}
  async track(name: string, userId: string | null, props: Record<string, string | number | boolean | null> = {}) {
    await this.prisma.analyticsEvent.create({ data: { name, userId, props } }).catch(() => undefined);
  }
}
