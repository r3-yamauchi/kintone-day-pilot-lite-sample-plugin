/**
 * where: src/utils/schedulerInteractionHelper.test.ts
 * what: schedulerInteractionHelper の単体テスト
 * why: 画面遷移URLと複製データ組み立ての退行を防ぐため
 */

import { describe, expect, it } from 'vitest';
import { KintoneRecord, PluginConfig } from '../types';
import {
  buildDuplicateRecordFields,
  buildRecordLinks,
  hasMoveChanged,
  hasResizeChanged
} from './schedulerInteractionHelper';

const CONFIG: PluginConfig = {
  resourceField: 'resource',
  eventNameField: 'eventName',
  startDateTimeField: 'start',
  endDateTimeField: 'end',
  descriptionField: 'description',
  colorField: 'color'
};

const RECORD: KintoneRecord = {
  $id: { value: '10' },
  resource: { value: '会議室A' },
  eventName: { value: '定例会議' },
  start: { value: '2026-02-10T00:00:00Z' },
  end: { value: '2026-02-11T00:00:00Z' },
  description: { value: '毎週' },
  color: { value: '#00AA66' }
};

describe('buildRecordLinks', () => {
  it('詳細と編集のURLを生成する', () => {
    expect(buildRecordLinks('https://example.cybozu.com', 15, '77')).toEqual({
      detailUrl: 'https://example.cybozu.com/k/15/show#record=77',
      editUrl: 'https://example.cybozu.com/k/15/show#record=77&mode=edit'
    });
  });
});

describe('buildDuplicateRecordFields', () => {
  it('設定対象フィールドを複製し、イベント名へコピー接尾辞を付ける', () => {
    expect(buildDuplicateRecordFields(RECORD, CONFIG)).toEqual({
      resource: { value: '会議室A' },
      eventName: { value: '定例会議 (コピー)' },
      start: { value: '2026-02-10T00:00:00Z' },
      end: { value: '2026-02-11T00:00:00Z' },
      description: { value: '毎週' },
      color: { value: '#00AA66' }
    });
  });
});

describe('hasMoveChanged', () => {
  it('移動前後が同一なら false を返す', () => {
    expect(
      hasMoveChanged({
        oldStart: '2026-02-10T00:00:00',
        oldEnd: '2026-02-11T00:00:00',
        oldResource: '会議室A',
        newStart: '2026-02-10T00:00:00',
        newEnd: '2026-02-11T00:00:00',
        newResource: '会議室A'
      })
    ).toBe(false);
  });

  it('開始/終了/リソースのいずれかが変われば true を返す', () => {
    expect(
      hasMoveChanged({
        oldStart: '2026-02-10T00:00:00',
        oldEnd: '2026-02-11T00:00:00',
        oldResource: '会議室A',
        newStart: '2026-02-11T00:00:00',
        newEnd: '2026-02-12T00:00:00',
        newResource: '会議室B'
      })
    ).toBe(true);
  });
});

describe('hasResizeChanged', () => {
  it('期間が同一なら false を返す', () => {
    expect(
      hasResizeChanged({
        oldStart: '2026-02-10T00:00:00',
        oldEnd: '2026-02-11T00:00:00',
        newStart: '2026-02-10T00:00:00',
        newEnd: '2026-02-11T00:00:00'
      })
    ).toBe(false);
  });

  it('開始または終了が変われば true を返す', () => {
    expect(
      hasResizeChanged({
        oldStart: '2026-02-10T00:00:00',
        oldEnd: '2026-02-11T00:00:00',
        newStart: '2026-02-10T00:00:00',
        newEnd: '2026-02-12T00:00:00'
      })
    ).toBe(true);
  });
});
