import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Res, UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { eventSchema, feedbackSchema, hackathonSubmissionSchema } from '@agi/shared';
import { Auth, ClientIp, MaybeAuth, OptionalAuth, Perm, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { PrismaService } from '../../common/prisma.service';
import { StorageService } from '../../infra/storage.service';
import { EventsService, payForEventSchema, speakerInputSchema } from './events.service';
import { upload } from '../profiles/profiles.controller';

const listSchema = z.object({ when: z.enum(['upcoming', 'past']).optional(), pillar: z.string().uuid().optional(), type: z.string().max(30).optional(), page: z.coerce.number().int().min(1).default(1) });
const speakersSchema = z.object({ speakers: z.array(speakerInputSchema).max(20) });
const checkinSchema = z.object({ token: z.string().max(80).optional(), userId: z.string().uuid().optional() });
const attendanceSchema = z.object({ emails: z.array(z.string().email()).max(5000) });
const materialsSchema = z.object({
  recordingUrl: z.string().url().optional().nullable().or(z.literal('')),
  slidesUrl: z.string().url().optional().nullable().or(z.literal('')),
  recap: z.string().max(4000).optional().nullable(),
});

@Controller()
export class EventsController {
  constructor(
    private readonly events: EventsService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  @OptionalAuth()
  @Get('events')
  list(@MaybeAuth() auth: AuthContext | undefined, @Query(new ZodPipe(listSchema)) q: z.infer<typeof listSchema>) {
    return this.events.list(auth, q);
  }

  @OptionalAuth()
  @Get('events/:slug')
  detail(@MaybeAuth() auth: AuthContext | undefined, @Param('slug') slug: string) {
    return this.events.detail(auth, slug);
  }

  @Public()
  @Get('events/:slug/calendar.ics')
  async ics(@Param('slug') slug: string, @Res() res: Response) {
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${slug}.ics"`);
    res.send(await this.events.ics(slug));
  }

  @Post('events/:id/register')
  register(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(payForEventSchema)) body: z.infer<typeof payForEventSchema>) {
    return this.events.register(auth, id, body);
  }

  @Put('events/:id/submission')
  submission(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hackathonSubmissionSchema)) body: z.infer<typeof hackathonSubmissionSchema>) {
    return this.events.submitProject(auth, id, body);
  }

  @Delete('events/:id/registration')
  cancel(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.cancel(auth, id);
  }

  @Get('events/:id/ticket')
  ticket(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.events.ticket(auth, id);
  }

  @Post('events/:id/feedback')
  @HttpCode(200)
  feedback(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(feedbackSchema)) b: z.infer<typeof feedbackSchema>) {
    return this.events.feedback(auth, id, b.rating, b.text);
  }

  @Get('me/events')
  mine(@Auth() auth: AuthContext) {
    return this.events.myEvents(auth);
  }

  // Staff

  @Perm('events.manage')
  @Get('admin/events')
  all() {
    return this.prisma.event.findMany({ orderBy: { startsAt: 'desc' }, take: 200, include: { _count: { select: { registrations: true } } } });
  }

  @Perm('events.manage')
  @Get('admin/events/:id')
  async one(@Param('id', ParseUUIDPipe) id: string) {
    const e = await this.prisma.event.findUniqueOrThrow({ where: { id }, include: { speakers: { orderBy: { order: 'asc' } } } });
    const speakers = await Promise.all(e.speakers.map(async (sp) => ({ ...sp, photoUrl: sp.photoKey ? await this.storage.signedUrl(sp.photoKey, 3600) : null })));
    return { ...e, speakers };
  }

  @Perm('events.manage')
  @Post('admin/events')
  create(@Auth() auth: AuthContext, @Body(new ZodPipe(eventSchema)) b: z.infer<typeof eventSchema>, @ClientIp() ip?: string) {
    return this.events.upsert(auth, null, b, ip);
  }

  @Perm('events.manage')
  @Put('admin/events/:id')
  update(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(eventSchema)) b: z.infer<typeof eventSchema>, @ClientIp() ip?: string) {
    return this.events.upsert(auth, id, b, ip);
  }

  @Perm('events.manage')
  @Post('admin/events/:id/cover')
  @UseInterceptors(upload(3))
  async cover(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('cover', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const key = await this.storage.put('cover', null, file.mimetype, file.buffer, file.mimetype.split('/')[1]);
    await this.prisma.event.update({ where: { id }, data: { coverKey: key } });
    return { ok: true };
  }

  @Perm('events.manage')
  @Put('admin/events/:id/speakers')
  speakers(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(speakersSchema)) b: z.infer<typeof speakersSchema>, @ClientIp() ip?: string) {
    return this.events.setSpeakers(auth, id, b.speakers, ip);
  }

  @Perm('events.manage')
  @Post('admin/events/:id/speakers/:speakerId/photo')
  @UseInterceptors(upload(3))
  async speakerPhoto(@Param('id', ParseUUIDPipe) id: string, @Param('speakerId', ParseUUIDPipe) speakerId: string, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ title: 'Choose a file to upload.' });
    const err = this.storage.validate('photo', file.mimetype, file.buffer);
    if (err) throw new BadRequestException({ title: err });
    const sp = await this.prisma.eventSpeaker.findFirst({ where: { id: speakerId, eventId: id } });
    if (!sp) throw new BadRequestException({ title: 'Save the speaker list first, then add a photo.' });
    const key = await this.storage.put('photo', null, file.mimetype, file.buffer, file.mimetype.split('/')[1]);
    await this.prisma.eventSpeaker.update({ where: { id: speakerId }, data: { photoKey: key } });
    return { ok: true };
  }

  @Perm('events.manage')
  @Put('admin/events/:id/materials')
  materials(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(materialsSchema)) b: z.infer<typeof materialsSchema>) {
    return this.prisma.event.update({ where: { id }, data: { recordingUrl: b.recordingUrl || null, slidesUrl: b.slidesUrl || null, recap: b.recap?.trim() || null } });
  }

  @Perm('events.manage')
  @Post('admin/events/:id/cancel')
  @HttpCode(200)
  cancelEvent(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.events.cancelEvent(auth, id, ip);
  }

  @Perm('events.checkin')
  @Get('admin/events/:id/registrations')
  regs(@Param('id', ParseUUIDPipe) id: string) {
    return this.events.registrations(id);
  }

  @Perm('events.checkin')
  @Post('admin/events/:id/checkin')
  @HttpCode(200)
  checkin(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(checkinSchema)) b: z.infer<typeof checkinSchema>) {
    return this.events.checkIn(auth, id, b);
  }

  @Perm('events.manage')
  @Post('admin/events/:id/attendance')
  @HttpCode(200)
  attendance(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(attendanceSchema)) b: z.infer<typeof attendanceSchema>) {
    return this.events.importAttendance(auth, id, b.emails);
  }

  @Perm('events.manage')
  @Post('admin/events/:id/finalise')
  @HttpCode(200)
  finalise(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.events.finalise(auth, id, ip);
  }
}
