/**
 * where: src/utils/validator.ts
 * what: プラグイン設定/イベント更新値のバリデーション
 * why: 不正設定や不正日時による実行時エラーを事前に抑止するため
 */

import { PluginConfig } from '../types';

const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/**
 * 設定の必須項目を検証
 */
export function validateRequiredConfig(config: Partial<PluginConfig>): { valid: boolean; message?: string } {
  if (!config.resourceField) {
    return { valid: false, message: 'リソースフィールドは必須です。' };
  }
  if (!config.eventNameField) {
    return { valid: false, message: 'イベント名フィールドは必須です。' };
  }
  if (!config.startDateTimeField) {
    return { valid: false, message: '開始日時フィールドは必須です。' };
  }
  if (!config.endDateTimeField) {
    return { valid: false, message: '終了日時フィールドは必須です。' };
  }
  return { valid: true };
}

/**
 * start < end を満たすかを検証
 */
export function validateDateOrder(start: string, end: string): boolean {
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();

  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return false;
  }

  return startMs < endMs;
}

/**
 * チェックボックス設定値（'true' / 'false'）を boolean 化
 */
export function toBooleanFlag(value: string | undefined, fallback: boolean = false): boolean {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return fallback;
}

/**
 * 数値文字列をピクセル値として解釈
 */
export function toNumberOrFallback(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return parsed;
}

/**
 * 色文字列が #RGB / #RRGGBB 形式かを検証する
 * 未指定値は許容する。
 */
export function isValidHexColor(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value !== 'string') {
    return false;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return true;
  }

  return HEX_COLOR_PATTERN.test(trimmed);
}
