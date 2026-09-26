import { beforeEach, describe, expect, it, vi } from 'vitest';

type Depo = typeof import('@/components/secimDeposu');
let depo: Depo;

// Depo modül düzeyinde durum tutuyor; her test taze bir kopyayla başlasın.
beforeEach(async () => {
  vi.resetModules();
  depo = await import('@/components/secimDeposu');
});

function istek(onPresler: (() => void)[] = [vi.fn(), vi.fn()]) {
  return {
    baslik: 'Sırala',
    secenekler: onPresler.map((onPress, i) => ({ label: `Seçenek ${i}`, onPress })),
  };
}

describe('secimDeposu — Android seçim menüsü deposu (spec 2026-09-25)', () => {
  it('secimIste isteği açar ve dinleyiciye haber verir', () => {
    const dinleyici = vi.fn();
    depo.secimAboneOl(dinleyici);
    const i = istek();
    depo.secimIste(i);
    expect(depo.secimDurumu()).toEqual({ istek: i, acik: true });
    expect(dinleyici).toHaveBeenCalledTimes(1);
  });

  it("secimSec önce kapatır, sonra onPress'i tam bir kez çağırır", () => {
    let onPressAnindaAcik: boolean | null = null;
    const onPress = vi.fn(() => {
      onPressAnindaAcik = depo.secimDurumu().acik;
    });
    depo.secimIste(istek([vi.fn(), onPress]));
    depo.secimSec(1);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPressAnindaAcik).toBe(false);
    expect(depo.secimDurumu().acik).toBe(false);
  });

  it("secimKapat hiçbir onPress'i çağırmadan kapatır", () => {
    const a = vi.fn();
    const b = vi.fn();
    depo.secimIste(istek([a, b]));
    depo.secimKapat();
    expect(depo.secimDurumu().acik).toBe(false);
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
  });

  it('menü açıkken gelen yeni istek eskisinin yerine geçer', () => {
    const eski = istek();
    const yeni = { ...istek(), baslik: 'Haritalarda aç' };
    depo.secimIste(eski);
    depo.secimIste(yeni);
    expect(depo.secimDurumu()).toEqual({ istek: yeni, acik: true });
  });

  it('geçersiz sıra numarası hata fırlatmadan yalnız kapatır', () => {
    depo.secimIste(istek());
    expect(() => depo.secimSec(99)).not.toThrow();
    expect(depo.secimDurumu().acik).toBe(false);
  });

  // Review Focus 1: kapanma animasyonu sırasında ikinci dokunuş.
  it('kapalıyken secimSec hiçbir şey yapmaz (çift dokunma)', () => {
    const onPress = vi.fn();
    depo.secimIste(istek([onPress]));
    depo.secimSec(0);
    depo.secimSec(0);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  // Review Focus 2: zincir menü.
  it('onPress içinden açılan yeni menü açık kalır', () => {
    const ikinci = { ...istek(), baslik: 'Araç seç' };
    depo.secimIste(istek([() => depo.secimIste(ikinci)]));
    depo.secimSec(0);
    expect(depo.secimDurumu()).toEqual({ istek: ikinci, acik: true });
  });

  it('kapanınca son istek içerik için tutulur (kapanma animasyonu boşalmasın)', () => {
    const i = istek();
    depo.secimIste(i);
    depo.secimKapat();
    expect(depo.secimDurumu().istek).toBe(i);
  });

  it('abonelikten çıkınca dinleyici çağrılmaz', () => {
    const dinleyici = vi.fn();
    const cik = depo.secimAboneOl(dinleyici);
    cik();
    depo.secimIste(istek());
    expect(dinleyici).not.toHaveBeenCalled();
  });
});
