/**
 * where: src/utils/dateHelper.ts
 * what: 日付レンジ・日時フォーマットの補助関数
 * why: Scheduler 表示期間と kintone 更新値を一貫した形式で扱うため
 */

import { DateRange } from '../types';

export type SchedulerViewMode = 'Month' | 'TwoMonths';

export interface SchedulerViewRange extends DateRange {
  days: number;
}

/**
 * 指定日の属する月の開始/終了（日付文字列）を返す
 */
export function getMonthRange(baseDate: Date): DateRange {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const end = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1);

  return {
    start: formatDate(start),
    end: formatDate(end)
  };
}

/**
 * 表示モード別の開始日と表示日数を返す
 */
export function getViewRange(baseDate: Date, viewMode: SchedulerViewMode): SchedulerViewRange {
  const start = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const monthCount = viewMode === 'TwoMonths' ? 2 : 1;
  const end = new Date(start);
  end.setMonth(end.getMonth() + monthCount);
  const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  return { start: formatDate(start), end: formatDate(end), days };
}

/**
 * 表示モードに応じた期間ラベルを返す
 */
export function formatViewLabel(baseDate: Date, viewMode: SchedulerViewMode): string {
  if (viewMode === 'Month') {
    return `${baseDate.getFullYear()}年${baseDate.getMonth() + 1}月`;
  }

  const nextMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 1);
  return `${baseDate.getFullYear()}年${baseDate.getMonth() + 1}月〜${nextMonth.getFullYear()}年${nextMonth.getMonth() + 1}月`;
}

/**
 * 前後移動時の基準日を返す
 */
export function moveBaseDate(baseDate: Date, viewMode: SchedulerViewMode, direction: -1 | 1): Date {
  const stepMonths = viewMode === 'TwoMonths' ? 2 : 1;
  return new Date(baseDate.getFullYear(), baseDate.getMonth() + (stepMonths * direction), 1);
}

/**
 * 今日ボタン押下時の基準日を返す
 */
export function getTodayBaseDate(_viewMode: SchedulerViewMode): Date {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), 1);
}

/**
 * Date を YYYY-MM-DD 形式へ変換する
 */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Date を kintone DATETIME 用のローカルISO(秒あり)へ変換する
 */
export function formatDateTime(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
}

/**
 * YYYY-MM-DD を翌日に進める
 */
export function addDays(dateString: string, days: number): string {
  const base = new Date(`${dateString}T00:00:00`);
  base.setDate(base.getDate() + days);
  return formatDate(base);
}
