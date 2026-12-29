import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { ApiError } from '@richebutler/contract';
import type { Response } from 'express';
import { CoreError, explained, type ErrorKind } from '@/core/errors';

export const STATUS: Record<ErrorKind, number> = { invalid: 400, forbidden: 403, missing: 404, conflict: 409 };

@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(raised: unknown, host: ArgumentsHost): void {
    const error = explained(raised);
    const response = host.switchToHttp().getResponse<Response>();
    const send = (status: number, message: string) => response.status(status).json({ message } satisfies ApiError);

    if (error instanceof CoreError) send(STATUS[error.kind], error.message);
    else if (error instanceof HttpException) send(error.getStatus(), error.message);
    else {
      // Database errors carry the values being saved, so only the outline is logged.
      const code = (error as { cause?: { code?: string } })?.cause?.code;
      const where = error instanceof Error ? error.stack?.split('\n').find(line => line.trim().startsWith('at ')) : '';
      console.error(`Unexpected error${code ? ` (database code ${code})` : ''}${where ?? ''}`);
      send(500, 'Something went wrong on the server. Nothing was saved.');
    }
  }
}
