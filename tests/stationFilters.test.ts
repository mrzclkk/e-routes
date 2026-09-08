import { expect, test } from 'vitest';
import { passesAccessFilter } from '@/store/stationFilters';
import type { Station } from '@/types';

const st = (access?: Station['access']): Station => ({ access }) as Station;

test('varsayılan (showRestricted=false): restricted gizlenir, gerisi görünür', () => {
  expect(passesAccessFilter(st('restricted'), false)).toBe(false);
  expect(passesAccessFilter(st('public'), false)).toBe(true);
  expect(passesAccessFilter(st('unknown'), false)).toBe(true);
  expect(passesAccessFilter(st(undefined), false)).toBe(true);
});

test('showRestricted=true: hepsi görünür', () => {
  expect(passesAccessFilter(st('restricted'), true)).toBe(true);
  expect(passesAccessFilter(st('public'), true)).toBe(true);
  expect(passesAccessFilter(st(undefined), true)).toBe(true);
});
