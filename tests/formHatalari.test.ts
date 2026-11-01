import { expect, test } from 'vitest';
import { alanHatasiniKaldir } from '@/utils/formHatalari';

test('düzenlenen alanın hatası silinir, diğerleri kalır', () => {
  const hatalar = { email: 'Geçerli bir e-posta yaz.', sifre: 'Şifre en az 6 karakter olmalı.' };
  expect(alanHatasiniKaldir(hatalar, 'email')).toEqual({ sifre: 'Şifre en az 6 karakter olmalı.' });
});

test('giriş nesnesini değiştirmez', () => {
  const hatalar = { ad: 'Ad gerekli.' };
  alanHatasiniKaldir(hatalar, 'ad');
  expect(hatalar).toEqual({ ad: 'Ad gerekli.' });
});

test('alanın hatası yoksa aynı nesne döner (gereksiz render yok)', () => {
  const hatalar = { sifre: 'Şifre en az 6 karakter olmalı.' };
  expect(alanHatasiniKaldir(hatalar, 'email')).toBe(hatalar);
});

test('boş hata nesnesinde de güvenli', () => {
  const bos = {};
  expect(alanHatasiniKaldir(bos, 'ad')).toBe(bos);
});
