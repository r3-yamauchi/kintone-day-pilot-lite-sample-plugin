/**
 * where: src/utils/validator.test.ts
 * what: validator の単体テスト
 * why: 設定/フラグ/数値変換の退行を防ぐため
 */

import { describe, expect, it } from 'vitest';
import {
  isValidHexColor,
  toBooleanFlag,
  toNumberOrFallback,
  validateDateOrder,
  validateRequiredConfig
} from './validator';

describe('validateRequiredConfig', () => {
  it('必須項目が揃っていれば valid=true', () => {
    const result = validateRequiredConfig({
      resourceField: 'resource',
      eventNameField: 'event_name',
      startDateTimeField: 'start',
      endDateTimeField: 'end'
    });

    expect(result).toEqual({ valid: true });
  });

  it('必須項目不足なら valid=false', () => {
    const result = validateRequiredConfig({
      resourceField: 'resource',
      eventNameField: '',
      startDateTimeField: 'start',
      endDateTimeField: 'end'
    });

    expect(result.valid).toBe(false);
    expect(result.message).toBe('イベント名フィールドは必須です。');
  });
});

describe('validateDateOrder', () => {
  it('start < end の場合は true', () => {
    expect(validateDateOrder('2026-02-10T00:00:00', '2026-02-10T01:00:00')).toBe(true);
  });

  it('同値または不正値なら false', () => {
    expect(validateDateOrder('2026-02-10T00:00:00', '2026-02-10T00:00:00')).toBe(false);
    expect(validateDateOrder('invalid', '2026-02-10T00:00:00')).toBe(false);
  });
});

describe('toBooleanFlag', () => {
  it('true/false を boolean へ変換する', () => {
    expect(toBooleanFlag('true')).toBe(true);
    expect(toBooleanFlag('false')).toBe(false);
  });

  it('未定義値は fallback を使う', () => {
    expect(toBooleanFlag(undefined, true)).toBe(true);
    expect(toBooleanFlag(undefined, false)).toBe(false);
  });
});

describe('toNumberOrFallback', () => {
  it('数値文字列を number へ変換する', () => {
    expect(toNumberOrFallback('40', 20)).toBe(40);
  });

  it('不正値は fallback を返す', () => {
    expect(toNumberOrFallback(undefined, 20)).toBe(20);
    expect(toNumberOrFallback('abc', 20)).toBe(20);
  });
});

describe('isValidHexColor', () => {
  it('#RGB/#RRGGBB 形式を許可する', () => {
    expect(isValidHexColor('#0f8')).toBe(true);
    expect(isValidHexColor('#00CC66')).toBe(true);
  });

  it('空文字は許可し、不正値は拒否する', () => {
    expect(isValidHexColor('')).toBe(true);
    expect(isValidHexColor('  ')).toBe(true);
    expect(isValidHexColor('blue')).toBe(false);
    expect(isValidHexColor('#12')).toBe(false);
  });
});
