export type ProviderErrorCode = 'NOT_FOUND' | 'NETWORK' | 'UNKNOWN';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;

  constructor(code: ProviderErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'ProviderError';
  }
}
