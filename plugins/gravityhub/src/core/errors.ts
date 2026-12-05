export type CoreErrorCode = 'bad_request' | 'not_found';

export class CoreError extends Error {
  readonly code: CoreErrorCode;

  constructor(code: CoreErrorCode, message: string) {
    super(message);
    this.name = 'CoreError';
    this.code = code;
  }
}

export const badRequest = (message: string): CoreError => new CoreError('bad_request', message);
export const notFound = (message: string): CoreError => new CoreError('not_found', message);
