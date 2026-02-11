/**
 * where: src/utils/dataConverter.ts
 * what: kintone レコードを Scheduler 用データへ変換
 * why: DayPilot が要求する events/resources 形式へ安全に変換するため
 */

import { KintoneRecord, PluginConfig, SchedulerEvent, SchedulerResource } from '../types';
import { addDays } from './dateHelper';

const DEFAULT_RESOURCE_NAME = '未設定リソース';
const DEFAULT_EVENT_COLOR = '#3c8dbc';
const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * レコードからユニークなリソース一覧を抽出
 */
export function extractResources(
  records: KintoneRecord[],
  resourceFieldCode: string,
  rowHeight?: number
): SchedulerResource[] {
  const unique = new Map<string, SchedulerResource>();

  for (const record of records) {
    const raw = record[resourceFieldCode]?.value;
    const name = toNonEmptyString(raw) ?? DEFAULT_RESOURCE_NAME;
    if (!unique.has(name)) {
      const resource: SchedulerResource = { id: name, name };
      if (typeof rowHeight === 'number') {
        resource.height = rowHeight;
      }
      unique.set(name, resource);
    }
  }

  return Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name, 'ja'));
}

/**
 * kintone レコード配列を Scheduler イベントへ変換
 */
export function convertRecordsToEvents(records: KintoneRecord[], config: PluginConfig): SchedulerEvent[] {
  const events: SchedulerEvent[] = [];

  for (const record of records) {
    const recordId = record.$id?.value;
    if (!recordId) {
      continue;
    }

    const startRaw = record[config.startDateTimeField]?.value;
    const endRaw = record[config.endDateTimeField]?.value;

    const normalizedStart = normalizeKintoneDateTime(startRaw, false);
    const normalizedEnd = normalizeKintoneDateTime(endRaw, true);

    if (!normalizedStart || !normalizedEnd) {
      continue;
    }

    if (new Date(normalizedEnd).getTime() <= new Date(normalizedStart).getTime()) {
      continue;
    }

    const resource = toNonEmptyString(record[config.resourceField]?.value) ?? DEFAULT_RESOURCE_NAME;
    const text = toNonEmptyString(record[config.eventNameField]?.value) ?? `レコード ${recordId}`;
    const description = config.descriptionField ? toNonEmptyString(record[config.descriptionField]?.value) : '';

    events.push({
      id: recordId,
      _recordId: recordId,
      text,
      start: normalizedStart,
      end: normalizedEnd,
      resource,
      cssClass: `kdp-event kdp-event-id-${encodeRecordId(recordId)}`,
      barColor: determineEventColor(record, config.colorField),
      toolTip: description ? `${text}\n${description}` : text
    });
  }

  return assignEventLines(events);
}

/**
 * kintone 日時文字列を DayPilot 用に正規化する
 * - DATE: start は 00:00:00、end は翌日 00:00:00（終端排他）
 * - DATETIME: 値をそのまま Date 変換できる形式へ統一
 */
export function normalizeKintoneDateTime(value: unknown, isEnd: boolean): string | null {
  const source = toNonEmptyString(value);
  if (!source) {
    return null;
  }

  // DATE フィールド想定
  if (/^\d{4}-\d{2}-\d{2}$/.test(source)) {
    if (isEnd) {
      return `${addDays(source, 1)}T00:00:00`;
    }
    return `${source}T00:00:00`;
  }

  const date = new Date(source);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString();
}

/**
 * 色フィールドからイベント色を決定する
 */
export function determineEventColor(record: KintoneRecord, colorFieldCode?: string): string {
  if (!colorFieldCode) {
    return DEFAULT_EVENT_COLOR;
  }

  const raw = toNonEmptyString(record[colorFieldCode]?.value);
  if (!raw) {
    return DEFAULT_EVENT_COLOR;
  }

  return HEX_COLOR_PATTERN.test(raw) ? raw : DEFAULT_EVENT_COLOR;
}

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function encodeRecordId(recordId: string): string {
  return recordId.replace(/[^A-Za-z0-9_-]/g, '_');
}

/**
 * リソース内の重なりイベントへ line を安定的に割り当てる
 * DayPilot は line 指定があると行内配置が安定し、ドラッグ中の見た目崩れを抑えやすい。
 */
function assignEventLines(events: SchedulerEvent[]): SchedulerEvent[] {
  const grouped = new Map<string, SchedulerEvent[]>();

  for (const event of events) {
    const group = grouped.get(event.resource);
    if (group) {
      group.push(event);
    } else {
      grouped.set(event.resource, [event]);
    }
  }

  for (const resourceEvents of grouped.values()) {
    resourceEvents.sort((a, b) => {
      const startDiff = new Date(a.start).getTime() - new Date(b.start).getTime();
      if (startDiff !== 0) {
        return startDiff;
      }

      const endDiff = new Date(a.end).getTime() - new Date(b.end).getTime();
      if (endDiff !== 0) {
        return endDiff;
      }

      return a.id.localeCompare(b.id);
    });

    const lineEnds: number[] = [];
    for (const event of resourceEvents) {
      const startMs = new Date(event.start).getTime();
      const endMs = new Date(event.end).getTime();

      let assignedLine = -1;
      for (let i = 0; i < lineEnds.length; i += 1) {
        if (lineEnds[i] <= startMs) {
          assignedLine = i;
          break;
        }
      }

      if (assignedLine === -1) {
        assignedLine = lineEnds.length;
        lineEnds.push(endMs);
      } else {
        lineEnds[assignedLine] = endMs;
      }

      event.line = assignedLine;
    }
  }

  return events;
}
