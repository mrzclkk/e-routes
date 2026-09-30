import { expect, test } from 'vitest';
import { moveItem, uniqueKeys } from '@/utils/reorder';
import { reorderRouteChain } from '@/utils/routeOrder';

const zincir = { stops: ['a', 'b'], destination: 'v' };

test('durak bir alta sürüklenince komşusuyla yer değiştirir', () => {
  expect(reorderRouteChain(zincir, 0, 1)).toEqual({ stops: ['b', 'a'], destination: 'v' });
});

test('durak bir üste sürüklenince komşusuyla yer değiştirir', () => {
  expect(reorderRouteChain(zincir, 1, 0)).toEqual({ stops: ['b', 'a'], destination: 'v' });
});

test('en alttaki durak varışın altına bırakılırsa varış olur', () => {
  expect(reorderRouteChain(zincir, 1, 2)).toEqual({ stops: ['a', 'v'], destination: 'b' });
});

test('varış bir üste çıkarsa üstündeki durak varış olur', () => {
  expect(reorderRouteChain(zincir, 2, 1)).toEqual({ stops: ['a', 'v'], destination: 'b' });
});

test('birden çok basamak sürüklenince aradakiler birer kayar', () => {
  expect(reorderRouteChain(zincir, 2, 0)).toEqual({ stops: ['v', 'a'], destination: 'b' });
  expect(reorderRouteChain(zincir, 0, 2)).toEqual({ stops: ['b', 'v'], destination: 'a' });
});

test('tek durak + varış: durak varışın altına bırakılınca ikisi yer değiştirir', () => {
  expect(reorderRouteChain({ stops: ['a'], destination: 'v' }, 0, 1)).toEqual({
    stops: ['v'],
    destination: 'a',
  });
});

test('aynı sıraya bırakma, sınır dışı ve durak yokken taşıma null döner', () => {
  expect(reorderRouteChain(zincir, 1, 1)).toBeNull();
  expect(reorderRouteChain(zincir, 0, 3)).toBeNull();
  expect(reorderRouteChain(zincir, -1, 1)).toBeNull();
  expect(reorderRouteChain({ stops: [] as string[], destination: 'v' }, 0, 0)).toBeNull();
});

test('reorderRouteChain girdiyi değiştirmez', () => {
  reorderRouteChain(zincir, 0, 2);
  expect(zincir).toEqual({ stops: ['a', 'b'], destination: 'v' });
});

test('moveItem sınırları ve tam sayı olmayan sırayı reddeder', () => {
  expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(moveItem([1, 2, 3], 1, 1)).toBeNull();
  expect(moveItem([1, 2, 3], 0.5, 1)).toBeNull();
  expect(moveItem([1, 2, 3], 0, 9)).toBeNull();
});

test('uniqueKeys yalnız çakışan anahtarlara sonek ekler', () => {
  expect(uniqueKeys(['a', 'b', 'a', 'a'])).toEqual(['a', 'b', 'a#2', 'a#3']);
  expect(uniqueKeys(['x', 'y'])).toEqual(['x', 'y']);
});
