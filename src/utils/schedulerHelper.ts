/**
 * where: src/utils/schedulerHelper.ts
 * what: Scheduler コンポーネント専用の補助関数
 * why: コンポーネント本体を簡潔に保つため
 */

import { DayPilot } from '@daypilot/daypilot-lite-react';
import { PluginConfig } from '../types';
import { SchedulerViewMode } from './dateHelper';

export function toViewMode(value: PluginConfig['viewMode']): SchedulerViewMode {
  if (value === 'Month' || value === 'TwoMonths') {
    return value;
  }
  return 'Month';
}

export function toKintoneDateValue(value: DayPilot.Date, fieldType: string | undefined, isEnd: boolean): string {
  if (fieldType === 'DATE') {
    const base = value.toString('yyyy-MM-dd');
    if (!isEnd) {
      return base;
    }
    return value.addDays(-1).toString('yyyy-MM-dd');
  }

  // DATETIME または型不明時は ISO UTC で保存
  const asDate = value.toDate();
  return asDate.toISOString().replace('.000', '');
}
