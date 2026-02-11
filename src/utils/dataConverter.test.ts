/**
 * where: src/utils/dataConverter.test.ts
 * what: dataConverter の単体テスト
 * why: 日付正規化・色判定・イベント変換の退行を防ぐため
 */

import { describe, expect, it } from 'vitest';
import {
  convertRecordsToEvents,
  determineEventColor,
  extractResources,
  normalizeKintoneDateTime
} from './dataConverter';
import { KintoneRecord, PluginConfig } from '../types';

const VALID_CONFIG: PluginConfig = {
  resourceField: 'resource',
  eventNameField: 'event_name',
  startDateTimeField: 'start',
  endDateTimeField: 'end',
  descriptionField: 'description',
  colorField: 'color'
};

function createRecord(params: {
  id: string;
  resource?: string;
  eventName?: string;
  start?: string;
  end?: string;
  description?: string;
  color?: string;
}): KintoneRecord {
  return {
    $id: { value: params.id },
    resource: { value: params.resource ?? '' },
    event_name: { value: params.eventName ?? '' },
    start: { value: params.start ?? '' },
    end: { value: params.end ?? '' },
    description: { value: params.description ?? '' },
    color: { value: params.color ?? '' }
  };
}

describe('normalizeKintoneDateTime', () => {
  it('DATE を start として 00:00:00 へ正規化する', () => {
    expect(normalizeKintoneDateTime('2026-02-10', false)).toBe('2026-02-10T00:00:00');
  });

  it('DATE を end として翌日 00:00:00 へ正規化する', () => {
    expect(normalizeKintoneDateTime('2026-02-10', true)).toBe('2026-02-11T00:00:00');
  });

  it('不正日時は null を返す', () => {
    expect(normalizeKintoneDateTime('invalid-date', false)).toBeNull();
  });
});

describe('extractResources', () => {
  it('重複を除去し、未設定は既定値へ集約する', () => {
    const records = [
      createRecord({ id: '1', resource: '会議室A' }),
      createRecord({ id: '2', resource: '会議室A' }),
      createRecord({ id: '3', resource: '' })
    ];

    const resources = extractResources(records, 'resource');
    expect(resources).toEqual([
      { id: '会議室A', name: '会議室A' },
      { id: '未設定リソース', name: '未設定リソース' }
    ]);
  });

  it('行高指定時は全リソースに高さを付与する', () => {
    const records = [
      createRecord({ id: '1', resource: '会議室A' }),
      createRecord({ id: '2', resource: '会議室B' })
    ];

    const resources = extractResources(records, 'resource', 72);
    expect(resources).toEqual([
      { id: '会議室A', name: '会議室A', height: 72 },
      { id: '会議室B', name: '会議室B', height: 72 }
    ]);
  });
});

describe('determineEventColor', () => {
  it('有効な16進カラーを返す', () => {
    const record = createRecord({ id: '1', color: '#12abEF' });
    expect(determineEventColor(record, 'color')).toBe('#12abEF');
  });

  it('無効な色は既定色へフォールバックする', () => {
    const record = createRecord({ id: '1', color: 'blue' });
    expect(determineEventColor(record, 'color')).toBe('#3c8dbc');
  });
});

describe('convertRecordsToEvents', () => {
  it('正しいレコードを Scheduler イベントへ変換する', () => {
    const records = [
      createRecord({
        id: '10',
        resource: '会議室B',
        eventName: '定例会議',
        start: '2026-02-10',
        end: '2026-02-10',
        description: '毎週の定例',
        color: '#00aa00'
      })
    ];

    const events = convertRecordsToEvents(records, VALID_CONFIG);
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({
      id: '10',
      _recordId: '10',
      text: '定例会議',
      start: '2026-02-10T00:00:00',
      end: '2026-02-11T00:00:00',
      resource: '会議室B',
      line: 0,
      cssClass: 'kdp-event kdp-event-id-10',
      barColor: '#00aa00',
      toolTip: '定例会議\n毎週の定例'
    });
  });

  it('start/end 不正レコードは除外する', () => {
    const records = [
      createRecord({ id: '1', start: '2026-02-10', end: '2026-02-10' }),
      createRecord({ id: '2', start: 'invalid', end: '2026-02-10' }),
      createRecord({ id: '3', start: '2026-02-10', end: 'invalid' })
    ];

    const events = convertRecordsToEvents(records, VALID_CONFIG);
    expect(events).toHaveLength(1);
    expect(events[0].id).toBe('1');
  });

  it('同一リソースで重なるイベントに line を割り当てる', () => {
    const records = [
      createRecord({
        id: '1',
        resource: '会議室A',
        eventName: 'イベント1',
        start: '2026-02-10T09:00:00+09:00',
        end: '2026-02-10T12:00:00+09:00'
      }),
      createRecord({
        id: '2',
        resource: '会議室A',
        eventName: 'イベント2',
        start: '2026-02-10T10:00:00+09:00',
        end: '2026-02-10T11:00:00+09:00'
      }),
      createRecord({
        id: '3',
        resource: '会議室A',
        eventName: 'イベント3',
        start: '2026-02-10T12:00:00+09:00',
        end: '2026-02-10T13:00:00+09:00'
      })
    ];

    const events = convertRecordsToEvents(records, VALID_CONFIG);
    const byId = new Map(events.map((event) => [event.id, event]));

    expect(byId.get('1')?.line).toBe(0);
    expect(byId.get('2')?.line).toBe(1);
    expect(byId.get('3')?.line).toBe(0);
  });
});
