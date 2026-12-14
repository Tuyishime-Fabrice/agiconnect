import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodSchema } from 'zod';

/** Validates a body or query with a shared zod schema; validation errors list field names (SRS 8.1). */
export class ZodPipe<T> implements PipeTransform {
  constructor(private readonly schema: ZodSchema<T>) {}
  transform(value: unknown): T {
    const r = this.schema.safeParse(value ?? {});
    if (!r.success) {
      throw new BadRequestException({
        title: 'Please check the highlighted fields.',
        errors: r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      });
    }
    return r.data;
  }
}

export function parseOrThrow<T>(schema: ZodSchema<T>, value: unknown): T {
  return new ZodPipe(schema).transform(value);
}
