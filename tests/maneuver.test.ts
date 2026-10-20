import { expect, test } from 'vitest';
import { maneuverIcon, yonMetni } from '@/utils/maneuver';

test('maneuverIcon: sağ/sol dönüş modifier ailesine düşer', () => {
  expect(maneuverIcon('turn', 'right')).toBe('arrow-right-top');
  expect(maneuverIcon('turn', 'left')).toBe('arrow-left-top');
});

test('maneuverIcon: hafif ve keskin dönüşler ayrı ikon', () => {
  expect(maneuverIcon('turn', 'slight right')).toBe('arrow-top-right');
  expect(maneuverIcon('turn', 'slight left')).toBe('arrow-top-left');
  expect(maneuverIcon('turn', 'sharp right')).toBe('arrow-right-bottom');
  expect(maneuverIcon('turn', 'sharp left')).toBe('arrow-left-bottom');
});

test('maneuverIcon: U dönüşü type ya da modifier üzerinden', () => {
  expect(maneuverIcon('turn', 'uturn')).toBe('arrow-u-left-top');
  expect(maneuverIcon('uturn', undefined)).toBe('arrow-u-left-top');
});

test('maneuverIcon: döner ada / kavşak artık düz oka düşmüyor', () => {
  expect(maneuverIcon('roundabout', 'right')).toBe('sign-direction');
  expect(maneuverIcon('rotary', 'left')).toBe('sign-direction');
  expect(maneuverIcon('roundabout turn', undefined)).toBe('sign-direction');
});

test('maneuverIcon: rampa ve birleşme', () => {
  expect(maneuverIcon('on ramp', 'slight right')).toBe('merge');
  expect(maneuverIcon('merge', 'left')).toBe('merge');
  expect(maneuverIcon('off ramp', 'left')).toBe('arrow-top-left');
  expect(maneuverIcon('off ramp', 'right')).toBe('arrow-top-right');
});

test('maneuverIcon: çatal sola/sağa', () => {
  expect(maneuverIcon('fork', 'slight left')).toBe('arrow-top-left');
  expect(maneuverIcon('fork', 'right')).toBe('arrow-top-right');
});

test('maneuverIcon: yol adı değişimi modifier ailesini korur', () => {
  expect(maneuverIcon('new name', 'right')).toBe('arrow-right-top');
  expect(maneuverIcon('end of road', 'left')).toBe('arrow-left-top');
});

test('maneuverIcon: varış → damalı bayrak', () => {
  expect(maneuverIcon('arrive', undefined)).toBe('flag-checkered');
});

test('maneuverIcon: düz / modifiersiz / bilinmeyen → yukarı ok', () => {
  expect(maneuverIcon('continue', 'straight')).toBe('arrow-up');
  expect(maneuverIcon('new name', undefined)).toBe('arrow-up');
  expect(maneuverIcon('', undefined)).toBe('arrow-up');
  expect(maneuverIcon('galaktik sıçrama', 'warp')).toBe('arrow-up');
});

test('yonMetni: modifier → Türkçe yön', () => {
  expect(yonMetni('left')).toBe('sola');
  expect(yonMetni('right')).toBe('sağa');
  expect(yonMetni('slight left')).toBe('hafif sola');
  expect(yonMetni('sharp right')).toBe('keskin sağa');
  expect(yonMetni('uturn')).toBe('geri dön');
  expect(yonMetni('straight')).toBe('düz');
  expect(yonMetni(undefined)).toBe('düz');
  // Ara durağa varış: modifier ("sağda") yön değil, banner "durak" demeli.
  expect(yonMetni('right', 'arrive')).toBe('durak');
  expect(yonMetni(undefined, 'arrive')).toBe('durak');
  expect(yonMetni('right', 'turn')).toBe('sağa');
});
