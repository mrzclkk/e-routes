/** Ağ ve gövde okumasını birlikte sınırlar; çevrimdışı ekranlar sonsuza kadar beklemez. */
export async function fetchJson<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = 15_000,
): Promise<{ status: number; ok: boolean; body: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const body = (await response.json().catch((error: unknown) => {
      // HTML gibi hata gövdelerinde HTTP durumunu koru; başarılı ama bozuk
      // JSON ise veri varmış gibi devam etme.
      if (!response.ok && !controller.signal.aborted) return {};
      throw error;
    })) as T;
    return { status: response.status, ok: response.ok, body };
  } finally {
    clearTimeout(timer);
  }
}
