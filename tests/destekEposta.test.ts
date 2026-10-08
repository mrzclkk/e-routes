import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as MailComposer from 'expo-mail-composer';
import { destekEpostasiAc, SUPPORT_EMAIL } from '@/components/SupportEmailButton';
import { destekMailtoAdresi } from '@/utils/destekEposta';
import { uyariGoster } from '@/utils/uyari';

// react-native kaynağı Vitest'te ayrıştırılamıyor (tests/hassasKonum.test.ts ile aynı yol);
// bileşen ve yerel modüller taklit. `vi.mock` çağrıları içe aktarmalardan önce çalışır (hoist).
const rn = vi.hoisted(() => ({
  platform: { OS: 'android' as 'android' | 'ios' },
  openURL: vi.fn(),
}));
vi.mock('react-native', () => ({
  Platform: rn.platform,
  Linking: { openURL: rn.openURL },
}));
vi.mock('expo-mail-composer', () => ({
  isAvailableAsync: vi.fn(),
  composeAsync: vi.fn(),
}));
vi.mock('@/components/Button', () => ({ default: () => null }));
vi.mock('@/utils/uyari', () => ({ uyariGoster: vi.fn() }));

describe('destekMailtoAdresi', () => {
  it('alıcı ve kodlanmış konu', () => {
    expect(destekMailtoAdresi('a@b.com', 'E-Route destek')).toBe(
      'mailto:a@b.com?subject=E-Route%20destek',
    );
  });

  it('Türkçe harf, iki nokta ve & güvenle kodlanır', () => {
    const adres = destekMailtoAdresi('a@b.com', 'İstasyon bildirimi: Şarj & Git');
    expect(adres).toBe(
      'mailto:a@b.com?subject=%C4%B0stasyon%20bildirimi%3A%20%C5%9Earj%20%26%20Git',
    );
    // Konu ayrıştırıldığında özgün metin geri gelir.
    const konu = new URL(adres).searchParams.get('subject');
    expect(konu).toBe('İstasyon bildirimi: Şarj & Git');
  });
});

// Android'de composeAsync e-posta uygulamasını bizim görevin içinde açıyordu: Gmail (hesapsız)
// görevi arka plana atınca uygulamanın tamamı gidiyordu (H7). openURL NEW_TASK ekliyor.
describe('destekEpostasiAc', () => {
  beforeEach(() => {
    rn.openURL.mockReset();
    vi.mocked(MailComposer.isAvailableAsync).mockReset().mockResolvedValue(true);
    vi.mocked(MailComposer.composeAsync).mockReset();
    vi.mocked(uyariGoster).mockReset();
  });

  it("Android: mailto'yu Linking.openURL ile açar, composeAsync'e dokunmaz", async () => {
    rn.platform.OS = 'android';
    await destekEpostasiAc('İstasyon bildirimi: Test');
    expect(rn.openURL).toHaveBeenCalledWith(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('İstasyon bildirimi: Test')}`,
    );
    expect(MailComposer.composeAsync).not.toHaveBeenCalled();
  });

  it('iOS: native oluşturma ekranı (composeAsync), openURL yok', async () => {
    rn.platform.OS = 'ios';
    await destekEpostasiAc('Konu');
    expect(MailComposer.composeAsync).toHaveBeenCalledWith({
      recipients: [SUPPORT_EMAIL],
      subject: 'Konu',
    });
    expect(rn.openURL).not.toHaveBeenCalled();
  });

  it('e-posta uygulaması yoksa iki platformda da adresi gösteren uyarı', async () => {
    for (const os of ['android', 'ios'] as const) {
      rn.platform.OS = os;
      vi.mocked(MailComposer.isAvailableAsync).mockResolvedValue(false);
      vi.mocked(uyariGoster).mockClear();
      await destekEpostasiAc();
      expect(uyariGoster).toHaveBeenCalledTimes(1);
      expect(vi.mocked(uyariGoster).mock.calls[0][1]).toContain(SUPPORT_EMAIL);
    }
    expect(rn.openURL).not.toHaveBeenCalled();
    expect(MailComposer.composeAsync).not.toHaveBeenCalled();
  });

  it('openURL reddedilirse (işleyici yok) uygulama çökmez, adresi gösteren uyarı çıkar', async () => {
    rn.platform.OS = 'android';
    rn.openURL.mockRejectedValue(new Error('Could not open URL'));
    await expect(destekEpostasiAc()).resolves.toBeUndefined();
    expect(uyariGoster).toHaveBeenCalledWith('Destek', expect.stringContaining(SUPPORT_EMAIL));
  });
});
