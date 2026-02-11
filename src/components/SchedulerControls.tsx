/**
 * where: src/components/SchedulerControls.tsx
 * what: Scheduler の操作系UI（期間移動・表示モード）
 * why: 表示ロジックとUIロジックを分離し、保守性を高めるため
 */

import React from 'react';
import { SchedulerViewMode } from '../utils/dateHelper';

interface SchedulerControlsProps {
  baseDate: Date;
  viewMode: SchedulerViewMode;
  viewLabel: string;
  visibleResourceCount: number;
  visibleEventCount: number;
  onPrev: (baseDate: Date, viewMode: SchedulerViewMode) => void;
  onToday: (viewMode: SchedulerViewMode) => void;
  onNext: (baseDate: Date, viewMode: SchedulerViewMode) => void;
  onViewModeChange: (viewMode: SchedulerViewMode) => void;
}

export const SchedulerControls: React.FC<SchedulerControlsProps> = ({
  baseDate,
  viewMode,
  viewLabel,
  visibleResourceCount,
  visibleEventCount,
  onPrev,
  onToday,
  onNext,
  onViewModeChange
}) => {
  return (
    <>
      <div className="scheduler-toolbar">
        <div className="scheduler-toolbar-left">
          <button type="button" className="scheduler-button" onClick={() => onPrev(baseDate, viewMode)}>
            前へ
          </button>
          <button type="button" className="scheduler-button" onClick={() => onToday(viewMode)}>
            今日へ
          </button>
          <button type="button" className="scheduler-button" onClick={() => onNext(baseDate, viewMode)}>
            次へ
          </button>
          <div className="scheduler-view-switch">
            {[
              { value: 'Month', label: '1か月' },
              { value: 'TwoMonths', label: '2か月' }
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                className={`scheduler-button ${viewMode === option.value ? 'scheduler-button-active' : ''}`}
                onClick={() => onViewModeChange(option.value as SchedulerViewMode)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="scheduler-toolbar-right">
          <span className="scheduler-month">{viewLabel}</span>
          <span className="scheduler-summary">リソース {visibleResourceCount}件 / イベント {visibleEventCount}件</span>
        </div>
      </div>
    </>
  );
};
