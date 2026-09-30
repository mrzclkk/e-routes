import { expect, test } from 'vitest';
import { moveInRouteChain } from '@/utils/routeOrder';

const zincir = { stops: ['a', 'b'], destination: 'v' };

test('durak aşağı taşınınca komşusuyla yer değiştirir', () => {
  expect(moveInRouteChain(zincir, 0, 1)).toEqual({ stops: ['b', 'a'], destination: 'v' });
});

test('durak yukarı taşınınca komşusuyla yer değiştirir', () => {
  expect(moveInRouteChain(zincir, 1, -1)).toEqual({ stops: ['b', 'a'], destination: 'v' });
});

test('en alttaki durak aşağı inerse varış olur, varış durak olur', () => {
  expect(moveInRouteChain(zincir, 1, 1)).toEqual({ stops: ['a', 'v'], destination: 'b' });
});

test('varış yukarı taşınınca üstündeki durakla yer değiştirir', () => {
  expect(moveInRouteChain(zincir, 2, -1)).toEqual({ stops: ['a', 'v'], destination: 'b' });
});

test('tek durak + varış: durak aşağı inince ikisi de yer değiştirir', () => {
  expect(moveInRouteChain({ stops: ['a'], destination: 'v' }, 0, 1)).toEqual({
    stops: ['v'],
    destination: 'a',
  });
});

test('zincirin başından yukarı, sonundan aşağı taşınamaz (null)', () => {
  expect(moveInRouteChain(zincir, 0, -1)).toBeNull();
  expect(moveInRouteChain(zincir, 2, 1)).toBeNull();
});

test('durak yokken (yalnız varış) hiçbir yöne taşınamaz', () => {
  const yalniz = { stops: [] as string[], destination: 'v' };
  expect(moveInRouteChain(yalniz, 0, -1)).toBeNull();
  expect(moveInRouteChain(yalniz, 0, 1)).toBeNull();
});

test('geçersiz sıra null döner ve girdiyi değiştirmez', () => {
  expect(moveInRouteChain(zincir, 5, -1)).toBeNull();
  expect(moveInRouteChain(zincir, -1, 1)).toBeNull();
  expect(zincir).toEqual({ stops: ['a', 'b'], destination: 'v' });
});
