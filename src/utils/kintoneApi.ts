/**
 * where: src/utils/kintoneApi.ts
 * what: kintone REST API 呼び出しユーティリティ
 * why: レコード/フィールド取得とレコード更新を再利用可能にするため
 */

import { KintoneField, KintoneRecord } from '../types';

const RECORD_FETCH_LIMIT = 500;

/**
 * 単発でレコードを取得する
 */
export async function fetchRecords(appId: number, query: string = ''): Promise<KintoneRecord[]> {
  const response = await window.kintone.api('/k/v1/records.json', 'GET', {
    app: appId,
    query
  });

  return (response.records || []) as KintoneRecord[];
}

/**
 * ページングで全件レコードを取得する
 */
export async function fetchAllRecords(appId: number, baseQuery: string = ''): Promise<KintoneRecord[]> {
  const allRecords: KintoneRecord[] = [];
  let offset = 0;

  while (true) {
    const pagingQuery = buildPagingQuery(baseQuery, RECORD_FETCH_LIMIT, offset);
    const records = await fetchRecords(appId, pagingQuery);
    allRecords.push(...records);

    if (records.length < RECORD_FETCH_LIMIT) {
      break;
    }

    offset += RECORD_FETCH_LIMIT;
  }

  return allRecords;
}

/**
 * フィールド定義を取得する
 */
export async function fetchFields(appId: number): Promise<Record<string, KintoneField>> {
  const response = await window.kintone.api('/k/v1/app/form/fields.json', 'GET', {
    app: appId
  });

  return (response.properties || {}) as Record<string, KintoneField>;
}

/**
 * 指定型のフィールドのみ抽出する
 */
export function filterFieldsByType(fields: Record<string, KintoneField>, types: string[]): KintoneField[] {
  return Object.values(fields)
    .filter((field) => types.includes(field.type))
    .sort((a, b) => a.label.localeCompare(b.label, 'ja'));
}

/**
 * レコード更新
 */
export async function updateRecord(
  appId: number,
  recordId: string,
  updateFields: Record<string, { value: string | number | null }>
): Promise<boolean> {
  try {
    await window.kintone.api('/k/v1/record.json', 'PUT', {
      app: appId,
      id: recordId,
      record: updateFields
    });
    return true;
  } catch (error) {
    console.error('[kintone-daypilot] レコード更新に失敗しました', {
      appId,
      recordId,
      updateFields,
      error
    });
    return false;
  }
}

/**
 * レコード作成
 */
export async function createRecord(
  appId: number,
  createFields: Record<string, { value: string | number | null }>
): Promise<string | null> {
  try {
    const response = await window.kintone.api('/k/v1/record.json', 'POST', {
      app: appId,
      record: createFields
    });
    const id = response.id;
    return typeof id === 'string' ? id : null;
  } catch (error) {
    console.error('[kintone-daypilot] レコード作成に失敗しました', {
      appId,
      createFields,
      error
    });
    return null;
  }
}

function buildPagingQuery(baseQuery: string, limit: number, offset: number): string {
  const normalized = baseQuery.trim();
  const paging = `limit ${limit} offset ${offset}`;

  if (!normalized) {
    return paging;
  }

  return `${normalized} ${paging}`;
}
