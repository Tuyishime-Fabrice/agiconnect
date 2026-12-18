import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { opportunityEditSchema, opportunitySubmitSchema, outcomeSchema, reportSchema } from '@agi/shared';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { PrismaService } from '../../common/prisma.service';
import { OpportunitiesService, listSchema } from './opportunities.service';

const saveSchema = z.object({ remind: z.boolean().default(true) });
const checklistSchema = z.object({ items: z.record(z.string(), z.boolean()) });
const rejectSchema = z.object({ reason: z.string().trim().min(3).max(500) });
const ruleSchema = z.object({ kind: z.enum(['keyword', 'domain']), pattern: z.string().trim().min(2).max(120), description: z.string().trim().min(3).max(200) });

@Controller()
export class OpportunitiesController {
  constructor(
    private readonly opps: OpportunitiesService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('opportunities/facets')
  facets(@Query('type') type?: string) {
    return this.opps.facets(type && type.length <= 30 ? type : undefined);
  }

  @OptionalAuth()
  @Get('opportunities')
  list(@MaybeAuth() auth: AuthContext | undefined, @Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.opps.list(auth, q);
  }

  @OptionalAuth()
  @Get('opportunities/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.opps.detail(auth, slug);
  }

  @Post('opportunities')
  submit(@Auth() auth: AuthContext, @Body(new ZodPipe(opportunitySubmitSchema)) b: z.infer<typeof opportunitySubmitSchema>) {
    return this.opps.submit(auth, b);
  }

  @Get('me/submissions')
  submissions(@Auth() auth: AuthContext) {
    return this.opps.mySubmissions(auth);
  }

  @Get('me/saved')
  saved(@Auth() auth: AuthContext) {
    return this.opps.saved(auth);
  }

  @Put('opportunities/:id/save')
  save(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(saveSchema)) b: { remind: boolean }) {
    return this.opps.save(auth, id, b.remind);
  }

  @Delete('opportunities/:id/save')
  unsave(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.opps.unsave(auth, id);
  }

  @Put('opportunities/:id/outcome')
  outcome(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(outcomeSchema)) b: z.infer<typeof outcomeSchema>) {
    return this.opps.outcome(auth, id, b.outcome);
  }

  @Post('opportunities/:id/report')
  @HttpCode(200)
  report(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(reportSchema)) b: z.infer<typeof reportSchema>) {
    return this.opps.report(auth, id, b.reason, b.details);
  }

  @Perm('opportunities.review')
  @Get('admin/opportunities')
  queue(@Query('status') status?: string) {
    return this.opps.queue(status);
  }

  @Perm('opportunities.review')
  @Get('admin/opportunities/:id')
  staffDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.opps.staffDetail(id);
  }

  @Perm('opportunities.review')
  @Put('admin/opportunities/:id')
  edit(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(opportunityEditSchema)) b: z.infer<typeof opportunityEditSchema>, @ClientIp() ip?: string) {
    return this.opps.edit(auth, id, b, ip);
  }

  @Perm('opportunities.review')
  @Put('admin/opportunities/:id/checklist')
  checklist(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(checklistSchema)) b: z.infer<typeof checklistSchema>) {
    return this.opps.setChecklist(auth, id, b.items);
  }

  @Perm('opportunities.review')
  @Post('admin/opportunities/:id/second-check')
  @HttpCode(200)
  second(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.opps.secondCheck(auth, id);
  }

  @Perm('opportunities.publish')
  @Post('admin/opportunities/:id/publish')
  @HttpCode(200)
  publish(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.opps.publish(auth, id, ip);
  }

  @Perm('opportunities.review')
  @Post('admin/opportunities/:id/reject')
  @HttpCode(200)
  reject(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rejectSchema)) b: { reason: string }, @ClientIp() ip?: string) {
    return this.opps.reject(auth, id, b.reason, ip);
  }

  @Perm('opportunities.publish')
  @Post('admin/opportunities/:id/archive')
  @HttpCode(200)
  archive(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.opps.archive(auth, id, ip);
  }

  @Perm('opportunities.review')
  @Get('admin/red-flag-rules')
  rules() {
    return this.prisma.redFlagRule.findMany({ orderBy: { createdAt: 'desc' } });
  }

  @Perm('opportunities.publish')
  @Post('admin/red-flag-rules')
  addRule(@Auth() auth: AuthContext, @Body(new ZodPipe(ruleSchema)) b: z.infer<typeof ruleSchema>) {
    return this.opps.addRule(auth, b.kind, b.pattern, b.description);
  }

  @Perm('opportunities.publish')
  @Delete('admin/red-flag-rules/:id')
  delRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.redFlagRule.update({ where: { id }, data: { active: false } });
  }
}
