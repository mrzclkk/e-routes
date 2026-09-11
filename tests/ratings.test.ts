import { expect, test } from 'vitest';
import { containsObjectionableContent, validateDisplayName, validateRating } from '@/types';

test('yorum filtresi açıkça sakıncalı ifadeyi reddeder', () => {
  expect(containsObjectionableContent('Bu yorum s.İ.k.t.i.r içeriyor')).toBe(true);
  expect(containsObjectionableContent('SİKTİR')).toBe(true);
  expect(validateRating(5, 's1kt1r')).toContain('topluluk kurallarına');
});

test('yorum filtresi normal istasyon deneyimini kabul eder', () => {
  expect(validateRating(4, 'İstasyon temizdi, iki soket de çalışıyordu.')).toBeNull();
});

test('herkese açık görünen ad da topluluk filtresinden geçer', () => {
  expect(validateDisplayName('Selim')).toBeNull();
  expect(validateDisplayName('s.İ.k.t.i.r')).toContain('topluluk kurallarına');
  expect(validateDisplayName(' '.repeat(3))).toContain('1–80');
  expect(validateDisplayName('a'.repeat(81))).toContain('1–80');
});

test('puan ve yorum uzunluğu doğrulaması korunur', () => {
  expect(validateRating(0, null)).toContain('1-5');
  expect(validateRating(5, 'a'.repeat(501))).toContain('500');
});
