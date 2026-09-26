import { describe, expect, it } from 'vitest';
import { anaEkranGeriEylemi, surusGeriEylemi, type SurusGeriDurumu } from '@/utils/geriTusu';
import { INITIAL_SHEET, sheetReducer, type Panel } from '@/utils/sheetPanels';
import type { Station } from '@/types';

// Android geri tuşu (fark listesi S1, S2): JS'te dinleyen olmayınca panel
// açıkken bile Activity bitiyor, uygulama yeniden açılınca her şey sıfırdan.
describe('anaEkranGeriEylemi', () => {
  const push = (panel: Panel) => sheetReducer(INITIAL_SHEET, { type: 'push', panel });

  it('yığında panel varsa en üsttekini kapatır (✕ ile aynı)', () => {
    expect(anaEkranGeriEylemi(push({ kind: 'stationList' }))).toBe('paneliKapat');
    expect(anaEkranGeriEylemi(push({ kind: 'directions' }))).toBe('paneliKapat');
    const ikiPanel = sheetReducer(push({ kind: 'directions' }), {
      type: 'push',
      panel: { kind: 'station', station: { id: 'a' } as Station },
    });
    expect(anaEkranGeriEylemi(ikiPanel)).toBe('paneliKapat');
  });

  it('panel yok ama sayfa açıksa (açılış orta basamakta) önce kapsüle indirir', () => {
    expect(anaEkranGeriEylemi(INITIAL_SHEET)).toBe('sayfayiIndir');
    const buyuk = sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'large' });
    expect(anaEkranGeriEylemi(buyuk)).toBe('sayfayiIndir');
  });

  it('panel yok ve sayfa kapsüldeyse karışmaz — Android varsayılanı (çıkış)', () => {
    const kapsul = sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'collapsed' });
    expect(anaEkranGeriEylemi(kapsul)).toBeNull();
  });
});

describe('surusGeriEylemi', () => {
  const surus: SurusGeriDurumu = {
    durumKarti: false,
    onayAcik: false,
    cekmeceAcik: false,
    varildi: false,
  };

  it('sürüşte onaysız çıkmaz: "Navigasyonu bitir?" kutusunu açar', () => {
    expect(surusGeriEylemi(surus)).toBe('onaySor');
  });

  it('kutu açıkken geri kutuyu kapatır (Vazgeç ile aynı), çekmece açık olsa bile', () => {
    expect(surusGeriEylemi({ ...surus, onayAcik: true })).toBe('onayiKapat');
    expect(surusGeriEylemi({ ...surus, onayAcik: true, cekmeceAcik: true })).toBe('onayiKapat');
  });

  it('çekmece açıksa önce çekmeceyi indirir', () => {
    expect(surusGeriEylemi({ ...surus, cekmeceAcik: true })).toBe('cekmeceyiIndir');
    expect(surusGeriEylemi({ ...surus, cekmeceAcik: true, varildi: true })).toBe('cekmeceyiIndir');
  });

  it('varıldıysa onaysız bitirir ("Vardınız" kartındaki Bitir de onay sormuyor)', () => {
    expect(surusGeriEylemi({ ...surus, varildi: true })).toBe('bitir');
  });

  it('"Konum gerekli" kartında karışmaz — varsayılan geri ekrandan çıkar', () => {
    expect(surusGeriEylemi({ ...surus, durumKarti: true })).toBeNull();
    expect(surusGeriEylemi({ ...surus, durumKarti: true, onayAcik: true })).toBeNull();
  });
});
