import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Alert } from 'react-native';
import { uyariGoster } from '@/utils/uyari';

// react-native kaynağı Vitest'te ayrıştırılamıyor (tests/hassasKonum.test.ts ile aynı yol).
vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
}));

beforeEach(() => {
  vi.mocked(Alert.alert).mockClear();
});

// Android'de RN `cancelable` varsayılanı false: geri tuşu kutuyu kapatmıyordu (H5).
describe('uyariGoster', () => {
  it('geri tuşuyla / dışarı dokunuşla kapanır: cancelable true', () => {
    uyariGoster('Başlık', 'Mesaj');
    expect(Alert.alert).toHaveBeenCalledWith('Başlık', 'Mesaj', undefined, {
      cancelable: true,
      onDismiss: undefined,
    });
  });

  it('düğmeleri olduğu gibi iletir', () => {
    const dugmeler = [
      { text: 'Vazgeç', style: 'cancel' as const },
      { text: 'Sil', style: 'destructive' as const, onPress: vi.fn() },
    ];
    uyariGoster('Aracı sil', 'Silinsin mi?', dugmeler);
    expect(vi.mocked(Alert.alert).mock.calls[0][2]).toBe(dugmeler);
  });

  it('kapanınca bir şey yapılması gerekiyorsa onDismiss iletilir', () => {
    const kapandi = vi.fn();
    uyariGoster('Başlık', undefined, undefined, kapandi);
    expect(vi.mocked(Alert.alert).mock.calls[0][3]).toEqual({
      cancelable: true,
      onDismiss: kapandi,
    });
  });
});
