/**
 * where: src/utils/schedulerInteractionHelper.ts
 * what: Scheduler の操作系（URL生成/複製データ組み立て）補助
 * why: コンポーネント本体の分岐を減らして保守性を上げるため
 */

import { KintoneRecord, PluginConfig } from '../types';

const DUPLICATED_SUFFIX = ' (コピー)';

export interface RecordLinks {
  detailUrl: string;
  editUrl: string;
}

export interface MoveChangeInput {
  oldStart: string;
  oldEnd: string;
  oldResource: string;
  newStart: string;
  newEnd: string;
  newResource: string;
}

export interface ResizeChangeInput {
  oldStart: string;
  oldEnd: string;
  newStart: string;
  newEnd: string;
}

export function buildRecordLinks(origin: string, appId: number, recordId: string): RecordLinks {
  return {
    detailUrl: `${origin}/k/${appId}/show#record=${recordId}`,
    editUrl: `${origin}/k/${appId}/show#record=${recordId}&mode=edit`
  };
}

export function hasMoveChanged(input: MoveChangeInput): boolean {
  return !(
    input.oldStart === input.newStart
    && input.oldEnd === input.newEnd
    && input.oldResource === input.newResource
  );
}

export function hasResizeChanged(input: ResizeChangeInput): boolean {
  return !(input.oldStart === input.newStart && input.oldEnd === input.newEnd);
}

export function buildDuplicateRecordFields(
  record: KintoneRecord,
  config: PluginConfig
): Record<string, { value: string | number | null }> {
  const fieldCodes = new Set(
    [
      config.resourceField,
      config.eventNameField,
      config.startDateTimeField,
      config.endDateTimeField,
      config.descriptionField,
      config.colorField
    ].filter((value): value is string => Boolean(value))
  );

  const next: Record<string, { value: string | number | null }> = {};
  for (const code of fieldCodes) {
    if (record[code] === undefined) {
      continue;
    }
    next[code] = {
      value: normalizeFieldValue(record[code].value)
    };
  }

  const rawEventName = record[config.eventNameField]?.value;
  if (typeof rawEventName === 'string') {
    next[config.eventNameField] = { value: `${rawEventName}${DUPLICATED_SUFFIX}` };
  }

  return next;
}

function normalizeFieldValue(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  return null;
}
