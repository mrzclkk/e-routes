import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.ts';

describe('loadEnv', () => {
  it('parses valid environment variables', () => {
    const env = loadEnv({
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_ANON_KEY: 'test-anon-key',
    });
    expect(env.SUPABASE_URL).toBe('http://127.0.0.1:54321');
  });

  it('throws when a required variable is missing', () => {
    expect(() => loadEnv({})).toThrow();
  });
});
