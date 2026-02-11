/**
 * where: src/utils/dateHelper.test.ts
 * what: dateHelper の単体テスト
 * why: 表示期間切替ロジックの退行を防ぐため
 */

import { describe, expect, it } from 'vitest';
import {
  formatViewLabel,
  getViewRange,
  moveBaseDate
} from './dateHelper';

describe('getViewRange', () => {
  it('Month は月初開始・月末日数を返す', () => {
    const range = getViewRange(new Date('2026-02-10T00:00:00'), 'Month');
    expect(range.start).toBe('2026-02-01');
    expect(range.days).toBe(28);
    expect(range.end).toBe('2026-03-01');
  });

  it('TwoMonths は月初開始で2か月分を返す', () => {
    const range = getViewRange(new Date('2026-02-10T00:00:00'), 'TwoMonths');
    expect(range.start).toBe('2026-02-01');
    expect(range.days).toBe(59);
    expect(range.end).toBe('2026-04-01');
  });

  it('TwoMonths は年またぎでも正しく返す', () => {
    const range = getViewRange(new Date('2026-12-25T00:00:00'), 'TwoMonths');
    expect(range.start).toBe('2026-12-01');
    expect(range.days).toBe(62);
    expect(range.end).toBe('2027-02-01');
  });
});

describe('formatViewLabel', () => {
  it('Month は年月ラベルを返す', () => {
    expect(formatViewLabel(new Date('2026-02-10T00:00:00'), 'Month')).toBe('2026年2月');
  });

  it('TwoMonths は2か月レンジラベルを返す', () => {
    expect(formatViewLabel(new Date('2026-02-10T00:00:00'), 'TwoMonths')).toBe('2026年2月〜2026年3月');
  });
});

describe('moveBaseDate', () => {
  it('Month は1か月単位で移動する', () => {
    const next = moveBaseDate(new Date('2026-02-10T00:00:00'), 'Month', 1);
    expect(next.getFullYear()).toBe(2026);
    expect(next.getMonth()).toBe(2);
    expect(next.getDate()).toBe(1);
  });

  it('TwoMonths は2か月単位で移動する', () => {
    const next = moveBaseDate(new Date('2026-02-10T00:00:00'), 'TwoMonths', 1);
    expect(next.getFullYear()).toBe(2026);
    expect(next.getMonth()).toBe(3);
    expect(next.getDate()).toBe(1);
  });
});
