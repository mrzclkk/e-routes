import { expect, test } from 'vitest';
import { formatClusterCount } from '@/utils/format';

test('formatClusterCount: 999 altı tam sayı', () => {
  expect(formatClusterCount(7)).toBe('7');
  expect(formatClusterCount(999)).toBe('999');
});

test('formatClusterCount: 1000+ Türkçe binlik kısaltma', () => {
  expect(formatClusterCount(1200)).toBe('1,2 B');
  expect(formatClusterCount(9900)).toBe('9,9 B');
});

test('formatClusterCount: 10 B üstü tam sayı', () => {
  expect(formatClusterCount(15098)).toBe('15 B');
});
