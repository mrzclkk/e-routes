import { expect, test } from 'vitest';
import {
  aktifYer,
  INITIAL_SHEET,
  sheetReducer,
  topEntry,
  type Panel,
  type SheetDetent,
} from '@/utils/sheetPanels';
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types';

const station = (id: string) => ({ id }) as Station;
const push = (panel: Panel, detent?: SheetDetent) => ({ type: 'push', panel, detent }) as const;

test('başlangıç: home, orta basamak (yakındaki istasyonlar açılışta görünür)', () => {
  expect(topEntry(INITIAL_SHEET)).toEqual({ panel: { kind: 'home' }, detent: 'medium' });
});

test('push varsayılan basamağı kullanır; pop öncekini kendi basamağında geri getirir', () => {
  let s = sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'medium' });
  s = sheetReducer(s, push({ kind: 'station', station: station('a') }));
  expect(topEntry(s).detent).toBe('medium');
  s = sheetReducer(s, push({ kind: 'directions' }));
  s = sheetReducer(s, { type: 'setDetent', detent: 'large' });
  s = sheetReducer(s, { type: 'pop' });
  expect(topEntry(s)).toEqual({
    panel: { kind: 'station', station: station('a') },
    detent: 'medium',
  });
  s = sheetReducer(s, { type: 'pop' });
  expect(topEntry(s)).toEqual({ panel: { kind: 'home' }, detent: 'medium' });
});

test('aynı türde panel üstüne gelirse yerini alır (başka pine dokunma)', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'station', station: station('a') }));
  s = sheetReducer(s, push({ kind: 'station', station: station('b') }));
  expect(s.stack).toHaveLength(2);
  expect(topEntry(s).panel).toEqual({ kind: 'station', station: station('b') });
});

test('pop home altına inmez; reset yalnız home bırakır', () => {
  expect(sheetReducer(INITIAL_SHEET, { type: 'pop' })).toBe(INITIAL_SHEET);
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'search', mode: 'explore' }));
  s = sheetReducer(
    s,
    push({
      kind: 'place',
      place: { id: 'p', name: 'p', address: '', coords: { latitude: 0, longitude: 0 } },
    }),
  );
  s = sheetReducer(s, { type: 'reset' });
  expect(s.stack).toEqual([{ panel: { kind: 'home' }, detent: 'collapsed' }]);
});

test('setDetent aynı değerde aynı nesneyi döndürür (gereksiz render yok)', () => {
  expect(sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'medium' })).toBe(INITIAL_SHEET);
});

test('açılıştan aşağı çekince yalnız arama kutusu kalır', () => {
  const s = sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'collapsed' });
  expect(topEntry(s).detent).toBe('collapsed');
});

test('replaceTop: altta aynı türden panel varsa onunla birleşir (çift yol tarifi yok)', () => {
  // Yol tarifi açıkken haritadaki koridor istasyonuna dokunuldu, kartta
  // "Yol tarifi"ne basıldı: [home, directions, station] → replaceTop(directions).
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'directions' }));
  s = sheetReducer(s, push({ kind: 'station', station: station('a') }));
  s = sheetReducer(s, { type: 'replaceTop', panel: { kind: 'directions' } });
  expect(s.stack.map((e) => e.panel.kind)).toEqual(['home', 'directions']);
  // ✕ (pop) doğrudan ana sayfaya döner; altta boş bir yol tarifi kalmaz.
  s = sheetReducer(s, { type: 'pop' });
  expect(s.stack.map((e) => e.panel.kind)).toEqual(['home']);
});

test('replaceTop: yığını büyütmeden üst paneli değiştirir', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'search', mode: 'explore' }));
  s = sheetReducer(s, {
    type: 'replaceTop',
    panel: { kind: 'station', station: station('a') },
  });
  expect(s.stack).toHaveLength(2);
  expect(topEntry(s)).toEqual({
    panel: { kind: 'station', station: station('a') },
    detent: 'medium',
  });
});

test('sayfa bildirimi: programla gönderilen snap beklenirken eski onChange yok sayılır', async () => {
  const { sayfaDegistiBildirimi, sayfaAnimasyonuBasladi } = await import('@/utils/sheetPanels');
  // Bekleyen yok: kullanıcı sürüklemesi olduğu gibi kabul.
  expect(sayfaDegistiBildirimi(null, 0)).toEqual({ kabul: true, bekleyen: null });
  // Arama açıldı (hedef 2) ama önceki kapanışın gecikmiş onChange(0)'ı geldi → yok say.
  expect(sayfaDegistiBildirimi(2, 0)).toEqual({ kabul: false, bekleyen: 2 });
  // Hedefe varıldı → kabul, bekleme biter.
  expect(sayfaDegistiBildirimi(2, 2)).toEqual({ kabul: true, bekleyen: null });
  // Klavye 'extend' ya da bizim snap'imiz aynı hedefe animasyon başlatırsa bekleme sürer.
  expect(sayfaAnimasyonuBasladi(2, 2)).toBe(2);
  // Kullanıcı başka basamağa sürükledi → bekleme düşer, sonraki onChange kabul.
  expect(sayfaAnimasyonuBasladi(2, 1)).toBeNull();
  expect(sayfaAnimasyonuBasladi(null, 1)).toBeNull();
});

test('kullanıcı sürüklemesi: hedef basamak animasyon BAŞLARKEN bildirilir (harita payı sayfayla birlikte kaysın)', async () => {
  const { sayfaErkenBildirimi } = await import('@/utils/sheetPanels');
  // Bekleyen yok (kullanıcı sürükledi), hedef son bildirilenden farklı → bildir.
  expect(sayfaErkenBildirimi(null, 0, 1)).toBe(1);
  // Zaten o basamak biliniyor → bildirme (gereksiz render yok).
  expect(sayfaErkenBildirimi(null, 1, 1)).toBeNull();
  // Programla gönderilen snap sürüyor → reducer zaten biliyor.
  expect(sayfaErkenBildirimi(2, 0, 2)).toBeNull();
  // Geçersiz hedef (kapanma) → bildirme.
  expect(sayfaErkenBildirimi(null, 1, -1)).toBeNull();
});

test('hızlı filtre çipi: aktif kategori üstteki kategori panelidir; aynı çipe tekrar basmak filtreyi kaldırır', async () => {
  const { aktifKategori, kategoriCipiEylemi } = await import('@/utils/sheetPanels');
  // Ana sayfada hiçbir çip aktif değil; dokunuş kategoriyi açar.
  expect(aktifKategori(INITIAL_SHEET)).toBeNull();
  const ac = kategoriCipiEylemi(INITIAL_SHEET, 'dc');
  expect(ac).toEqual({ type: 'push', panel: { kind: 'category', category: 'dc', center: null } });

  const dcAcik = sheetReducer(INITIAL_SHEET, ac);
  expect(aktifKategori(dcAcik)).toBe('dc');
  // Aynı çipe tekrar: filtre kalkar, önceki panele (ana sayfa) dönülür.
  expect(kategoriCipiEylemi(dcAcik, 'dc')).toEqual({ type: 'pop' });
  expect(aktifKategori(sheetReducer(dcAcik, kategoriCipiEylemi(dcAcik, 'dc')))).toBeNull();

  // Başka çipe: kategori DEĞİŞİR (yığın derinleşmez), aktif olan yeni çiptir.
  const acGecis = sheetReducer(dcAcik, kategoriCipiEylemi(dcAcik, 'ac'));
  expect(aktifKategori(acGecis)).toBe('ac');
  expect(acGecis.stack).toHaveLength(2);

  // Kategori listesinden bir istasyon kartı açıldıysa üstte kart var: çip aktif görünmez
  // (harita da o anda kategoriye süzülmüyor — ikisi aynı kaynaktan).
  const kart = sheetReducer(dcAcik, push({ kind: 'station', station: station('a') }));
  expect(aktifKategori(kart)).toBeNull();
});

const yer = (id: string): PlaceResult =>
  ({ id, name: `Yer ${id}`, coords: { latitude: 40, longitude: 30 } }) as PlaceResult;

test('aktifYer: yığında yer kartı yoksa null', () => {
  expect(aktifYer(INITIAL_SHEET)).toBeNull();
  const s = sheetReducer(INITIAL_SHEET, push({ kind: 'station', station: station('a') }));
  expect(aktifYer(s)).toBeNull();
});

test('aktifYer: yer kartı açıkken o yer; üstüne panel açılınca da kalır', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'place', place: yer('agora') }));
  expect(aktifYer(s)?.id).toBe('agora');
  s = sheetReducer(
    s,
    push({ kind: 'category', category: 'all', center: { latitude: 40, longitude: 30 } }),
  );
  expect(aktifYer(s)?.id).toBe('agora');
  s = sheetReducer(s, push({ kind: 'station', station: station('a') }));
  expect(aktifYer(s)?.id).toBe('agora');
});

test('aktifYer: kart kapanınca (pop) pin de gider; aramadan yer değişince yenisi', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'place', place: yer('agora') }));
  s = sheetReducer(s, { type: 'pop' });
  expect(aktifYer(s)).toBeNull();

  s = sheetReducer(INITIAL_SHEET, push({ kind: 'search', mode: 'explore' }));
  s = sheetReducer(s, { type: 'replaceTop', panel: { kind: 'place', place: yer('a') } });
  expect(aktifYer(s)?.id).toBe('a');
  s = sheetReducer(s, push({ kind: 'search', mode: 'explore' }));
  s = sheetReducer(s, { type: 'replaceTop', panel: { kind: 'place', place: yer('b') } });
  // En üstteki yer kartı kazanır.
  expect(aktifYer(s)?.id).toBe('b');
});

test('aktifYer: yol tarifine geçilince (kart yer değiştirir) yer pini bırakılır, rota varışı çizer', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'place', place: yer('agora') }));
  s = sheetReducer(s, { type: 'replaceTop', panel: { kind: 'directions' } });
  expect(aktifYer(s)).toBeNull();
});
