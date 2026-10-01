import { expect, test } from 'vitest';
import { toUserMessage, UserError } from '@/services/errors';

const OFFLINE = 'İnternete ulaşılamıyor. Bağlantını kontrol edip tekrar dene.';
const GENERIC = 'Bir şeyler ters gitti. Tekrar dene.';

test('UserError mesajı olduğu gibi geçer', () => {
  expect(toUserMessage(new UserError('Rota bulunamadı.'))).toBe('Rota bulunamadı.');
});

test('Expo fetch ağ arızası → çevrimdışı mesajı', () => {
  expect(toUserMessage(new Error('fetch failed: UnexpectedException: hostname'))).toBe(OFFLINE);
});

test('Firestore çevrimdışı (`unavailable`) → çevrimdışı mesajı, genel hata değil', () => {
  const hata = Object.assign(new Error('Failed to get document because the client is offline.'), {
    code: 'unavailable',
  });
  expect(toUserMessage(hata)).toBe(OFFLINE);
});

test('tanınmayan Firebase kodu → genel mesaj', () => {
  expect(toUserMessage(Object.assign(new Error('x'), { code: 'permission-denied' }))).toBe(GENERIC);
});
