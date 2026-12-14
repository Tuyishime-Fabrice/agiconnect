import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { Auth, ClientIp, Entitled, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { RecognitionService } from './recognition.service';
import { RateLimitService } from '../../common/rate-limit.service';

const manualSchema = z.object({ minutes: z.number().int().min(1).max(6000), description: z.string().trim().min(3).max(200), reason: z.string().trim().min(3).max(500), occurredAt: z.string().date() });
const revokeSchema = z.object({ reason: z.string().trim().min(3).max(500) });

@Controller()
export class RecognitionController {
  constructor(
    private readonly rec: RecognitionService,
    private readonly rl: RateLimitService,
  ) {}

  @Public()
  @Get('verify/:code')
  async verify(@Param('code') code: string, @ClientIp() ip?: string) {
    await this.rl.enforce(`verify:${ip}`, 60, 3600);
    return this.rec.verify(code);
  }

  @Get('me/certificates')
  certificates(@Auth() auth: AuthContext) {
    return this.rec.certificates(auth);
  }

  @Get('certificates/:code/pdf')
  async certPdf(@Auth() auth: AuthContext, @Param('code') code: string, @Res() res: Response) {
    const r = await this.rec.certificatePdf(auth, code);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="certificate-${r.code}.pdf"`);
    res.send(r.pdf);
  }

  @Get('me/cpd')
  cpd(@Auth() auth: AuthContext, @Query('year') year?: string) {
    return this.rec.cpd(auth.userId, year ? Number(year) : undefined);
  }

  @Entitled('cpd')
  @Get('me/cpd/statement')
  async cpdPdf(@Auth() auth: AuthContext, @Query('year') year: string | undefined, @Res() res: Response) {
    const pdf = await this.rec.cpdPdf(auth, year ? Number(year) : undefined);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="cpd-statement.pdf"');
    res.send(pdf);
  }

  @Get('me/points')
  points(@Auth() auth: AuthContext) {
    return this.rec.points(auth.userId);
  }

  @Perm('members.manage')
  @Post('admin/members/:id/cpd')
  manual(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(manualSchema)) b: z.infer<typeof manualSchema>, @ClientIp() ip?: string) {
    return this.rec.addManualCpd(auth, id, b.minutes, b.description, b.reason, new Date(b.occurredAt), ip);
  }

  @Perm('members.manage')
  @Post('admin/certificates/:id/revoke')
  revoke(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(revokeSchema)) b: { reason: string }, @ClientIp() ip?: string) {
    return this.rec.revoke(auth, id, b.reason, ip);
  }
}
