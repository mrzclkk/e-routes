import { expect, test } from 'vitest';
import { distinctOperator } from '@/utils/text';

test('distinctOperator: operatör adı istasyon adıyla aynıysa gizlenir', () => {
  expect(distinctOperator({ name: 'ZES', operator: 'ZES' })).toBeNull();
  expect(distinctOperator({ name: 'Charge Mahal', operator: 'charge mahal ' })).toBeNull();
  expect(distinctOperator({ name: 'Şarjİstasyon', operator: 'SARJISTASYON' })).toBeNull();
});

test('distinctOperator: farklı operatör korunur', () => {
  expect(distinctOperator({ name: 'Serdivan AVM', operator: 'ZES' })).toBe('ZES');
});

test('distinctOperator: operatör yoksa null', () => {
  expect(distinctOperator({ name: 'X', operator: null })).toBeNull();
  expect(distinctOperator({ name: 'X', operator: '  ' })).toBeNull();
});
