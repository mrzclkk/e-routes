import { act } from 'react-test-renderer';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderHook } from './helpers';
import { useIlkCizimIzleme } from '@/components/ilkCizimIzleme';

// Android harita pinleri (fark listesi S5, N5): `tracksViewChanges={false}`
// verilen pinin bitmap'i, alt öğeleri yerleşmeden alınıyordu — yarım daire,
// ikonsuz pin, yazısız rota etiketi. İzleme açık başlayıp bir sonraki
// render'da kapanınca kütüphane son kez, tam yerleşimle çiziyor.
const platform = vi.hoisted(() => ({ OS: 'android' as 'android' | 'ios' }));
vi.mock('react-native', () => ({ Platform: platform }));

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test('Android: izleme açık başlar, bir sonraki render’da kapanır', async () => {
  platform.OS = 'android';
  const hook = await renderHook(() => useIlkCizimIzleme(), undefined);
  expect(hook.result).toBe(true);
  await act(async () => {
    vi.runAllTimers();
  });
  expect(hook.result).toBe(false);
});

test('Android: bir kez kapandıktan sonra yeniden açılmaz (sürekli izleme pahalı)', async () => {
  platform.OS = 'android';
  const hook = await renderHook(() => useIlkCizimIzleme(), undefined);
  await act(async () => {
    vi.runAllTimers();
  });
  await hook.rerender(undefined);
  expect(hook.result).toBe(false);
});

// iOS (ölçüldü 2026-10-01): kütüphane `false`'u marker haritaya eklenmeden önce yutuyor;
// izleme sonsuza dek açık kalıp her pini her karede bitmap'e çeviriyordu. `false`
// marker eklendikten SONRAKİ render'da ikinci kez gitmeli — Android ile aynı desen.
test('iOS: izleme açık başlar, marker eklendikten sonraki render’da kapanır', async () => {
  platform.OS = 'ios';
  const hook = await renderHook(() => useIlkCizimIzleme(), undefined);
  expect(hook.result).toBe(true);
  await act(async () => {
    vi.runAllTimers();
  });
  expect(hook.result).toBe(false);
});

test('iOS: bir kez kapandıktan sonra yeniden açılmaz (sürekli izleme = kare başına bitmap)', async () => {
  platform.OS = 'ios';
  const hook = await renderHook(() => useIlkCizimIzleme(), undefined);
  await act(async () => {
    vi.runAllTimers();
  });
  await hook.rerender(undefined);
  expect(hook.result).toBe(false);
});
