import { z } from 'zod';

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

/** Node tarafı (backend script'leri, testler) için. Deno Edge Function'lar `Deno.env.get` kullanır. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Geçersiz ortam değişkenleri: ${result.error.message}`);
  }
  return result.data;
}
