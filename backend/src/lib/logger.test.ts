import { describe, expect, it, vi } from 'vitest';
import { logger } from './logger.ts';

describe('logger', () => {
  it('writes structured JSON to console.info', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    logger.info('merhaba', { requestId: 'abc' });
    expect(spy).toHaveBeenCalledOnce();
    const payload = JSON.parse(spy.mock.calls[0]?.[0] as string);
    expect(payload).toMatchObject({ level: 'info', message: 'merhaba', requestId: 'abc' });
    spy.mockRestore();
  });
});
