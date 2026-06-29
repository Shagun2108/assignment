import {
  PipeTransform,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown, _metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException(this.formatErrors(result.error));
    }
    return result.data;
  }

  private formatErrors(error: ZodError): { message: string; errors: unknown[] } {
    return {
      message: 'Validation failed',
      errors: error.errors.map((e) => ({
        field: e.path.join('.') || 'root',
        message: e.message,
      })),
    };
  }
}
