import { expect, test, vi } from 'vitest';
import { directionsUrl } from '@/services/externalMaps';

// `directionsUrl` saf ama modül `Linking`/`Platform` içeri alıyor; Vitest
// react-native kaynağını ayrıştıramıyor (tests/location.test.ts ile aynı
// desen). `vi.mock` hoist edildiği için import'un üstte olması sorun değil.
vi.mock('react-native', () => ({
  Linking: { openURL: vi.fn() },
  Platform: { OS: 'ios' },
}));

const SERDIVAN = { latitude: 40.7594, longitude: 30.3444 };
const KADIKOY = { latitude: 40.9903, longitude: 29.0299 };

test('Google bağlantısı https şeması kullanıyor — uygulama yoksa tarayıcı açılsın', () => {
  const url = directionsUrl('google', KADIKOY, 'Trugo Kadıköy');

  // `comgooglemaps://` DEĞİL: o şema iOS'ta LSApplicationQueriesSchemes
  // gerektiriyor ve kurulu değilse hiçbir şey açılmıyor.
  expect(url.startsWith('https://www.google.com/maps/dir/')).toBe(true);
  expect(url).toContain('destination=40.9903,29.0299');
  expect(url).toContain('travelmode=driving');
});

test('başlangıç verilmezse bağlantıya origin eklenmiyor (uygulama mevcut konumu kullansın)', () => {
  expect(directionsUrl('google', KADIKOY)).not.toContain('origin=');
  expect(directionsUrl('apple', KADIKOY)).not.toContain('saddr=');
});

test('başlangıç verilirse iki uç da bağlantıya giriyor', () => {
  expect(directionsUrl('google', KADIKOY, undefined, SERDIVAN)).toContain('origin=40.7594,30.3444');

  const apple = directionsUrl('apple', KADIKOY, undefined, SERDIVAN);
  expect(apple).toContain('saddr=40.7594,30.3444');
  expect(apple).toContain('daddr=40.9903,29.0299');
});

test('Apple bağlantısı yol tarifi başlatıyor, sadece konum göstermiyor', () => {
  const url = directionsUrl('apple', KADIKOY);
  // Eski davranış `q=`/`ll=` ile pini gösteriyordu; `daddr` + `dirflg=d`
  // doğrudan sürüş tarifini açıyor.
  expect(url).toContain('daddr=');
  expect(url).toContain('dirflg=d');
  expect(url).not.toContain('ll=');
});

test('sistem seçicisi (geo:) etiketi kaçırılmış biçimde taşıyor', () => {
  const url = directionsUrl('other', KADIKOY, 'Trugo Kadıköy');
  expect(url.startsWith('geo:40.9903,29.0299')).toBe(true);
  // Boşluk ve parantez ham bırakılırsa bağlantı bozuluyor.
  expect(url).toContain(encodeURIComponent('(Trugo Kadıköy)'));
});
