import { Body, Controller, Delete, Get, HttpCode, Post, Put, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { z } from 'zod';
import { onboardingSchema, preferencesSchema, privacySchema, profileSchema } from '@agi/shared';
import { Auth, Entitled, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { ProfilesService } from './profiles.service';

export const upload = (maxMb = 5) => FileInterceptor('file', { limits: { fileSize: maxMb * 1024 * 1024, files: 1 } });

const whatsappSchema = z.object({ granted: z.boolean(), phone: z.string().max(20).optional().nullable() });
const verificationSchema = z.object({ kind: z.enum(['student_proof', 'professional_claim']), note: z.string().max(1000).optional() });
const instSchema = z.object({ email: z.string().trim().toLowerCase().email() });
const tokenSchema = z.object({ token: z.string().min(20) });
const mentorSchema = z.object({ topics: z.array(z.string().trim().max(60)).min(1).max(8), monthlyCap: z.number().int().min(1).max(20).default(4) });

@Controller()
export class ProfilesController {
  constructor(private readonly profiles: ProfilesService) {}

  @Public()
  @Get('pillars')
  pillars() {
    return this.profiles.pillars();
  }

  @Get('me/profile')
  get(@Auth() auth: AuthContext) {
    return this.profiles.get(auth);
  }

  @Put('me/profile')
  update(@Auth() auth: AuthContext, @Body(new ZodPipe(profileSchema)) body: z.infer<typeof profileSchema>) {
    return this.profiles.update(auth, body);
  }

  @Post('me/onboarding')
  @HttpCode(200)
  onboard(@Auth() auth: AuthContext, @Body(new ZodPipe(onboardingSchema)) body: z.infer<typeof onboardingSchema>) {
    return this.profiles.onboard(auth, body);
  }

  @Put('me/privacy')
  privacy(@Auth() auth: AuthContext, @Body(new ZodPipe(privacySchema)) body: z.infer<typeof privacySchema>) {
    return this.profiles.updatePrivacy(auth, body);
  }

  @Post('me/photo')
  @UseInterceptors(upload(2))
  photo(@Auth() auth: AuthContext, @UploadedFile() file?: Express.Multer.File) {
    return this.profiles.uploadPhoto(auth, file);
  }

  @Delete('me/photo')
  removePhoto(@Auth() auth: AuthContext) {
    return this.profiles.removePhoto(auth);
  }

  @Get('me/preferences')
  prefs(@Auth() auth: AuthContext) {
    return this.profiles.preferences(auth);
  }

  @Put('me/preferences')
  setPrefs(@Auth() auth: AuthContext, @Body(new ZodPipe(preferencesSchema)) body: z.infer<typeof preferencesSchema>) {
    return this.profiles.setPreferences(auth, body);
  }

  @Put('me/whatsapp')
  whatsapp(@Auth() auth: AuthContext, @Body(new ZodPipe(whatsappSchema)) body: z.infer<typeof whatsappSchema>) {
    return this.profiles.setWhatsapp(auth, body.granted, body.phone ?? null, 'settings');
  }

  @Post('me/verification')
  @UseInterceptors(upload(5))
  verification(@Auth() auth: AuthContext, @Body(new ZodPipe(verificationSchema)) body: z.infer<typeof verificationSchema>, @UploadedFile() file?: Express.Multer.File) {
    return this.profiles.requestVerification(auth, body.kind, body.note, file);
  }

  @Post('me/verification/institution-email')
  @HttpCode(200)
  instStart(@Auth() auth: AuthContext, @Body(new ZodPipe(instSchema)) body: { email: string }) {
    return this.profiles.startInstitutionEmail(auth, body.email);
  }

  @Post('me/verification/institution-email/confirm')
  @HttpCode(200)
  instConfirm(@Auth() auth: AuthContext, @Body(new ZodPipe(tokenSchema)) body: { token: string }) {
    return this.profiles.confirmInstitutionEmail(auth, body.token);
  }

  @Entitled('mentor.apply')
  @Post('me/mentor')
  @HttpCode(200)
  mentor(@Auth() auth: AuthContext, @Body(new ZodPipe(mentorSchema)) body: z.infer<typeof mentorSchema>) {
    return this.profiles.applyMentor(auth, body.topics, body.monthlyCap);
  }
}
