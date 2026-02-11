/**
 * where: src/components/Scheduler.tsx
 * what: DayPilot Lite を使ったリソーススケジューラー表示
 * why: kintone 一覧画面でリソース別の月間予定を可視化するため
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DayPilot, DayPilotScheduler } from '@daypilot/daypilot-lite-react';
import { KintoneField, KintoneRecord, PluginConfig, SchedulerResource } from '../types';
import { SchedulerControls } from './SchedulerControls';
import { createRecord, fetchAllRecords, fetchFields } from '../utils/kintoneApi';
import { convertRecordsToEvents, extractResources } from '../utils/dataConverter';
import {
  formatViewLabel,
  getTodayBaseDate,
  getViewRange,
  moveBaseDate,
  SchedulerViewMode
} from '../utils/dateHelper';
import { toViewMode } from '../utils/schedulerHelper';
import { useSchedulerConfig } from './useSchedulerConfig';
import { buildDuplicateRecordFields, buildRecordLinks } from '../utils/schedulerInteractionHelper';
import { toBooleanFlag, toNumberOrFallback } from '../utils/validator';

interface SchedulerProps {
  appId: number;
  config: PluginConfig;
  queryCondition: string;
}

export const Scheduler: React.FC<SchedulerProps> = ({ appId, config, queryCondition }) => {
  const schedulerControlRef = useRef<DayPilot.Scheduler | null>(null);
  const customMenuRef = useRef<HTMLDivElement | null>(null);
  const suppressCreateUntilRef = useRef<number>(0);
  const [viewMode, setViewMode] = useState<SchedulerViewMode>(toViewMode(config.viewMode));
  const [baseDate, setBaseDate] = useState<Date>(getTodayBaseDate(toViewMode(config.viewMode)));
  const [scrollToTodayToken, setScrollToTodayToken] = useState<number>(0);
  const [contextMenuState, setContextMenuState] = useState<{ x: number; y: number; recordId: string } | null>(null);
  const [records, setRecords] = useState<KintoneRecord[]>([]);
  const [fields, setFields] = useState<Record<string, KintoneField>>({});
  const [holidays, setHolidays] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => getViewRange(baseDate, viewMode), [baseDate, viewMode]);
  const viewLabel = useMemo(() => formatViewLabel(baseDate, viewMode), [baseDate, viewMode]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [allRecords, appFields] = await Promise.all([
        fetchAllRecords(appId, queryCondition),
        fetchFields(appId)
      ]);
      setRecords(allRecords);
      setFields(appFields);
    } catch (err) {
      console.error('[kintone-daypilot] データ取得に失敗しました', err);
      setError('スケジューラー表示に必要なデータ取得に失敗しました。');
    } finally {
      setLoading(false);
    }
  }, [appId, queryCondition]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allEvents = useMemo(() => convertRecordsToEvents(records, config), [records, config]);
  const rowHeight = toNumberOrFallback(config.cellHeight, 36);
  const resources = useMemo<SchedulerResource[]>(
    () => extractResources(records, config.resourceField, rowHeight),
    [records, config.resourceField, rowHeight]
  );

  const visibleEvents = useMemo(() => {
    const startMs = new Date(`${range.start}T00:00:00`).getTime();
    const endMs = new Date(`${range.end}T00:00:00`).getTime();
    return allEvents.filter((event) => {
      const eventStart = new Date(event.start).getTime();
      const eventEnd = new Date(event.end).getTime();
      return eventEnd > startMs && eventStart < endMs;
    });
  }, [allEvents, range.end, range.start]);

  const editable = toBooleanFlag(config.enableEventEdit, false);
  const creatable = toBooleanFlag(config.enableEventCreate, false);
  const enableHolidays = toBooleanFlag(config.enableHolidays, false);

  useEffect(() => {
    const loadHolidays = async () => {
      if (!enableHolidays) {
        setHolidays(new Set());
        return;
      }

      const year = baseDate.getFullYear();
      const years = [year - 1, year, year + 1];
      const result = new Set<string>();

      await Promise.all(
        years.map(async (targetYear) => {
          try {
            const response = await fetch(`https://holidays-jp.github.io/api/v1/${targetYear}/date.json`);
            if (!response.ok) {
              return;
            }
            const json = await response.json() as Record<string, string>;
            Object.keys(json).forEach((date) => result.add(date));
          } catch (err) {
            console.error(`[kintone-daypilot] ${targetYear}年の祝日取得に失敗しました`, err);
          }
        })
      );

      setHolidays(result);
    };

    void loadHolidays();
  }, [baseDate, enableHolidays]);

  const schedulerConfig = useSchedulerConfig({
    appId,
    config,
    rangeStart: range.start,
    rangeDays: range.days,
    visibleResources: resources,
    visibleEvents: visibleEvents as DayPilot.EventData[],
    records,
    fields,
    editable,
    creatable,
    enableHolidays,
    holidays,
    loadData,
    shouldSuppressCreate: () => Date.now() < suppressCreateUntilRef.current
  });

  const openRecord = useCallback(
    (recordId: string, mode: 'detail' | 'edit') => {
      const links = buildRecordLinks(window.location.origin, appId, recordId);
      const url = mode === 'detail' ? links.detailUrl : links.editUrl;
      window.open(url, '_blank', 'noopener');
    },
    [appId]
  );

  const handleDuplicate = useCallback(
    async (recordId: string) => {
      const sourceRecord = records.find((record) => record.$id?.value === recordId);
      if (!sourceRecord) {
        alert('複製元レコードが見つかりません。');
        return;
      }
      const createdRecordId = await createRecord(appId, buildDuplicateRecordFields(sourceRecord, config));
      if (!createdRecordId) {
        alert('レコードの複製に失敗しました。');
        return;
      }
      await loadData();
      openRecord(createdRecordId, 'edit');
    },
    [appId, config, loadData, openRecord, records]
  );

  useEffect(() => {
    const wrapper = document.getElementById('daypilot-scheduler-wrapper');
    if (!wrapper) {
      return;
    }

    const extractRecordId = (target: HTMLElement): string | null => {
      const eventEl = target.closest('.kdp-event');
      if (!(eventEl instanceof HTMLElement)) {
        return null;
      }
      const className = eventEl.className;
      const match = className.match(/kdp-event-id-([A-Za-z0-9_-]+)/);
      return match ? match[1].replace(/_/g, '_') : null;
    };

    const onContextMenu = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      const recordId = extractRecordId(target);
      if (!recordId) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      suppressCreateUntilRef.current = Date.now() + 500;
      setContextMenuState({ x: event.clientX, y: event.clientY, recordId });
    };

    const onMouseDownCapture = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }
      const recordId = extractRecordId(target);
      if (!recordId) {
        return;
      }
      const isMacControlClick = event.ctrlKey && event.button === 0;
      const isRightClick = event.button === 2;
      if (isMacControlClick || isRightClick) {
        suppressCreateUntilRef.current = Date.now() + 800;
      }
    };

    const onMouseDown = (event: MouseEvent) => {
      if (!contextMenuState) {
        return;
      }
      const target = event.target;
      if (target instanceof Node && customMenuRef.current?.contains(target)) {
        return;
      }
      setContextMenuState(null);
    };

    const onScroll = () => {
      setContextMenuState(null);
    };

    wrapper.addEventListener('contextmenu', onContextMenu, true);
    wrapper.addEventListener('mousedown', onMouseDownCapture, true);
    document.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      wrapper.removeEventListener('contextmenu', onContextMenu, true);
      wrapper.removeEventListener('mousedown', onMouseDownCapture, true);
      document.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [contextMenuState]);

  useEffect(() => {
    if (scrollToTodayToken === 0) {
      return;
    }
    const timerId = window.setTimeout(() => {
      schedulerControlRef.current?.scrollTo(DayPilot.Date.today().addDays(-2));
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [scrollToTodayToken]);

  if (loading) {
    return <div className="scheduler-loading">読み込み中...</div>;
  }

  if (error) {
    return <div className="scheduler-error">{error}</div>;
  }

  return (
    <div className="scheduler-container">
      <SchedulerControls
        baseDate={baseDate}
        viewMode={viewMode}
        viewLabel={viewLabel}
        visibleResourceCount={resources.length}
        visibleEventCount={visibleEvents.length}
        onPrev={(date, mode) => setBaseDate(moveBaseDate(date, mode, -1))}
        onToday={(mode) => {
          setBaseDate(getTodayBaseDate(mode));
          setScrollToTodayToken((prev) => prev + 1);
        }}
        onNext={(date, mode) => setBaseDate(moveBaseDate(date, mode, 1))}
        onViewModeChange={(mode) => setViewMode(mode)}
      />
      <div className="scheduler-board">
        <DayPilotScheduler
          {...schedulerConfig}
          controlRef={(control: DayPilot.Scheduler) => {
            schedulerControlRef.current = control;
          }}
        />
      </div>
      {contextMenuState && (
        <div
          ref={customMenuRef}
          className="scheduler-custom-contextmenu"
          style={{ left: `${contextMenuState.x}px`, top: `${contextMenuState.y}px` }}
        >
          <button
            type="button"
            className="scheduler-custom-contextmenu-item"
            onClick={() => {
              openRecord(contextMenuState.recordId, 'detail');
              setContextMenuState(null);
            }}
          >
            詳細
          </button>
          <button
            type="button"
            className="scheduler-custom-contextmenu-item"
            onClick={() => {
              openRecord(contextMenuState.recordId, 'edit');
              setContextMenuState(null);
            }}
          >
            編集
          </button>
          <button
            type="button"
            className="scheduler-custom-contextmenu-item"
            onClick={() => {
              void handleDuplicate(contextMenuState.recordId);
              setContextMenuState(null);
            }}
          >
            複製
          </button>
        </div>
      )}
    </div>
  );
};
