import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  passwordSchema,
  registerSchema,
  totpEnableSchema,
  verifyEmailSchema,
} from '@agi/shared';
import { AllowUnverified, Auth, MaybeAuth, OptionalAuth, Public } from '../../common/decorators';
import { ZodPipe } from '../../common/zod.pipe';
import type { AuthContext } from '../../common/auth.types';
import { AuthService } from './auth.service';
import { OAuthService } from './oauth.service';
import { CSRF_COOKIE, setCsrfCookie, validCsrf } from '../../common/session.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly oauth: OAuthService,
  ) {}

  @Public()
  @Get('csrf')
  csrf(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const cur = req.cookies?.[CSRF_COOKIE];
    const token = cur && validCsrf(cur, cur) ? cur : setCsrfCookie(res);
    return { csrfToken: token, oauth: this.oauth.enabled() };
  }

  @OptionalAuth()
  @Get('me')
  me(@MaybeAuth() auth: AuthContext | undefined) {
    return this.auth.me(auth);
  }

  @Public()
  @Post('register')
  @HttpCode(202)
  register(@Body(new ZodPipe(registerSchema)) body: z.infer<typeof registerSchema>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.register(body, req, res);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body(new ZodPipe(loginSchema)) body: z.infer<typeof loginSchema>, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(body, req, res);
  }

  @OptionalAuth()
  @Post('logout')
  @HttpCode(200)
  logout(@MaybeAuth() auth: AuthContext | undefined, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(auth, res);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(200)
  verifyEmail(@Body(new ZodPipe(verifyEmailSchema)) body: { token: string }, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.verifyEmail(body.token, req, res);
  }

  @AllowUnverified()
  @Post('resend-verification')
  @HttpCode(200)
  resend(@Auth() auth: AuthContext) {
    return this.auth.resendVerification(auth);
  }

  @Public()
  @Post('password/forgot')
  @HttpCode(202)
  forgot(@Body(new ZodPipe(passwordResetRequestSchema)) body: { email: string }, @Req() req: Request) {
    return this.auth.forgotPassword(body.email, req);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(200)
  reset(@Body(new ZodPipe(passwordResetSchema)) body: { token: string; password: string }) {
    return this.auth.resetPassword(body.token, body.password);
  }

  @AllowUnverified()
  @Post('password/change')
  @HttpCode(200)
  change(@Auth() auth: AuthContext, @Body(new ZodPipe(z.object({ current: z.string().max(200), password: passwordSchema }))) body: { current: string; password: string }) {
    return this.auth.changePassword(auth, body.current, body.password);
  }

  @AllowUnverified()
  @Post('totp/setup')
  totpSetup(@Auth() auth: AuthContext) {
    return this.auth.totpSetup(auth);
  }

  @AllowUnverified()
  @Post('totp/enable')
  @HttpCode(200)
  totpEnable(@Auth() auth: AuthContext, @Body(new ZodPipe(totpEnableSchema)) body: { code: string }) {
    return this.auth.totpEnable(auth, body.code);
  }

  @AllowUnverified()
  @Post('totp/verify')
  @HttpCode(200)
  totpVerify(@Auth() auth: AuthContext, @Body(new ZodPipe(z.object({ code: z.string().min(6).max(12) }))) body: { code: string }) {
    return this.auth.totpVerify(auth, body.code);
  }

  @Post('totp/disable')
  @HttpCode(200)
  totpDisable(@Auth() auth: AuthContext, @Body(new ZodPipe(z.object({ code: z.string().min(6).max(12) }))) body: { code: string }) {
    return this.auth.totpDisable(auth, body.code);
  }

  @Post('phone/send')
  @HttpCode(200)
  phoneSend(@Auth() auth: AuthContext, @Body(new ZodPipe(otpSendSchema)) body: { phone: string }) {
    return this.auth.sendPhoneOtp(auth, body.phone);
  }

  @Post('phone/verify')
  @HttpCode(200)
  phoneVerify(@Auth() auth: AuthContext, @Body(new ZodPipe(otpVerifySchema)) body: { phone: string; code: string }) {
    return this.auth.verifyPhoneOtp(auth, body.phone, body.code);
  }

  @AllowUnverified()
  @Get('sessions')
  sessions(@Auth() auth: AuthContext) {
    return this.auth.listSessions(auth);
  }

  @AllowUnverified()
  @Delete('sessions/:id')
  revoke(@Auth() auth: AuthContext, @Param('id', ParseUUIDPipe) id: string) {
    return this.auth.revokeSession(auth, id);
  }

  @Public()
  @Get('oauth/:provider/start')
  async oauthStart(@Param('provider') provider: string, @Query('next') next: string | undefined, @Res() res: Response) {
    this.oauth.assertProvider(provider);
    res.redirect(302, await this.oauth.start(provider, next));
  }

  @Public()
  @Get('oauth/:provider/callback')
  async oauthCallback(
    @Param('provider') provider: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    this.oauth.assertProvider(provider);
    res.redirect(302, await this.oauth.callback(provider, code, state, req, res));
  }
}
