import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response, Request } from 'express';
import { Prisma } from '@prisma/client';

/** Errors follow RFC 7807 problem details (SRS 8.1). Internal errors never leak details. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly log = new Logger('Error');
  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request & { id?: string }>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: Record<string, unknown> = { type: 'about:blank', title: 'Something went wrong on our side. Please try again.' };
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      body = typeof r === 'string' ? { type: 'about:blank', title: r } : { type: 'about:blank', ...(r as object) };
      if (!body.title) body.title = (r as { message?: string }).message ?? exception.message;
      delete body.statusCode;
      delete body.message;
      delete body.error;
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2002') {
      status = HttpStatus.CONFLICT;
      body = { type: 'about:blank', title: 'This already exists.' };
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2025') {
      status = HttpStatus.NOT_FOUND;
      body = { type: 'about:blank', title: 'Not found.' };
    } else {
      this.log.error(`request ${req.id ?? ''} failed: ${(exception as Error)?.message ?? exception}`, (exception as Error)?.stack);
    }
    res.status(status).type('application/problem+json').json({ status, ...body, instance: req.originalUrl?.split('?')[0] });
  }
}
