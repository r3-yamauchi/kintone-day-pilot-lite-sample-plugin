/**
 * where: src/components/useSchedulerConfig.ts
 * what: Scheduler 設定オブジェクト生成と操作系イベント処理
 * why: Scheduler コンポーネント本体の責務を削減し可読性を保つため
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { DayPilot } from '@daypilot/daypilot-lite-react';
import { KintoneField, KintoneRecord, PluginConfig, SchedulerResource } from '../types';
import { createRecord, updateRecord } from '../utils/kintoneApi';
import { toKintoneDateValue } from '../utils/schedulerHelper';
import {
  buildDuplicateRecordFields,
  buildRecordLinks,
  hasMoveChanged,
  hasResizeChanged
} from '../utils/schedulerInteractionHelper';
import { toNumberOrFallback } from '../utils/validator';

const DEBUG_CONTEXT_MENU = false;
const DEBUG_LOG_ELEMENT_ID = 'kintone-daypilot-debug-log';

interface UseSchedulerConfigParams {
  appId: number;
  config: PluginConfig;
  rangeStart: string;
  rangeDays: number;
  visibleResources: SchedulerResource[];
  visibleEvents: DayPilot.EventData[];
  records: KintoneRecord[];
  fields: Record<string, KintoneField>;
  editable: boolean;
  creatable: boolean;
  enableHolidays: boolean;
  holidays: Set<string>;
  loadData: () => Promise<void>;
  shouldSuppressCreate?: () => boolean;
}

export function useSchedulerConfig(params: UseSchedulerConfigParams): DayPilot.SchedulerConfig {
  const clickTimerRef = useRef<number | null>(null);
  const pendingMoveOriginRef = useRef<Record<string, { start: string; end: string; resource: string }>>({});
  const pendingResizeOriginRef = useRef<Record<string, { start: string; end: string }>>({});
  const toComparableDateTime = useCallback(
    (value: DayPilot.Date): string => value.toString('yyyy-MM-ddTHH:mm:ss'),
    []
  );

  const appendDebugLog = useCallback((message: string, payload?: Record<string, unknown>): void => {
    if (!DEBUG_CONTEXT_MENU) {
      return;
    }
    const detail = payload ? ` ${JSON.stringify(payload)}` : '';
    const line = `[kintone-daypilot][contextmenu] ${message}${detail}`;
    // フィルタ設定に左右されにくいよう、error レベルでも出力する。
    console.error(line);

    const schedulerContainer = document.querySelector('.scheduler-container');
    if (!schedulerContainer) {
      return;
    }

    let logEl = document.getElementById(DEBUG_LOG_ELEMENT_ID);
    if (!logEl) {
      logEl = document.createElement('div');
      logEl.id = DEBUG_LOG_ELEMENT_ID;
      logEl.style.margin = '6px 0 10px';
      logEl.style.padding = '6px 8px';
      logEl.style.border = '1px solid #f59e0b';
      logEl.style.background = '#fffbeb';
      logEl.style.color = '#92400e';
      logEl.style.fontSize = '12px';
      logEl.style.maxHeight = '140px';
      logEl.style.overflow = 'auto';
      logEl.style.whiteSpace = 'pre-wrap';
      schedulerContainer.insertBefore(logEl, schedulerContainer.firstChild);
    }

    const entry = document.createElement('div');
    entry.textContent = `${new Date().toISOString()} ${line}`;
    logEl.prepend(entry);
    while (logEl.childElementCount > 20) {
      logEl.removeChild(logEl.lastElementChild as ChildNode);
    }
  }, []);

  const openRecord = useCallback(
    (recordId: string, mode: 'detail' | 'edit') => {
      const links = buildRecordLinks(window.location.origin, params.appId, recordId);
      const url = mode === 'detail' ? links.detailUrl : links.editUrl;
      window.open(url, '_blank', 'noopener');
    },
    [params.appId]
  );

  const handleEventUpdate = useCallback(
    async (eventId: string, newStart: DayPilot.Date, newEnd: DayPilot.Date, newResource: string) => {
      const startFieldType = params.fields[params.config.startDateTimeField]?.type;
      const endFieldType = params.fields[params.config.endDateTimeField]?.type;

      const updateFields: Record<string, { value: string | number | null }> = {
        [params.config.startDateTimeField]: {
          value: toKintoneDateValue(newStart, startFieldType, false)
        },
        [params.config.endDateTimeField]: {
          value: toKintoneDateValue(newEnd, endFieldType, true)
        },
        [params.config.resourceField]: { value: newResource }
      };

      const updated = await updateRecord(params.appId, eventId, updateFields);
      if (!updated) {
        throw new Error('failed to update record');
      }
    },
    [
      params.appId,
      params.config.endDateTimeField,
      params.config.resourceField,
      params.config.startDateTimeField,
      params.fields
    ]
  );

  const handleEventDuplicate = useCallback(
    async (recordId: string) => {
      const sourceRecord = params.records.find((record) => record.$id?.value === recordId);
      if (!sourceRecord) {
        alert('複製元レコードが見つかりません。');
        return;
      }

      const createdRecordId = await createRecord(
        params.appId,
        buildDuplicateRecordFields(sourceRecord, params.config)
      );
      if (!createdRecordId) {
        alert('レコードの複製に失敗しました。');
        return;
      }

      await params.loadData();
      openRecord(createdRecordId, 'edit');
    },
    [params.appId, params.config, params.loadData, params.records, openRecord]
  );

  const handleRangeCreate = useCallback(
    async (args: DayPilot.SchedulerTimeRangeSelectedArgs) => {
      args.control.clearSelection();
      const originalEvent = (args as { originalEvent?: MouseEvent }).originalEvent;
      if (originalEvent && (originalEvent.button === 2 || originalEvent.ctrlKey)) {
        return;
      }
      if (params.shouldSuppressCreate?.()) {
        return;
      }
      if (!params.creatable) {
        return;
      }

      const confirmed = window.confirm('この範囲で新規イベントを作成しますか？');
      if (!confirmed) {
        return;
      }

      const startFieldType = params.fields[params.config.startDateTimeField]?.type;
      const endFieldType = params.fields[params.config.endDateTimeField]?.type;
      const createFields: Record<string, { value: string | number | null }> = {
        [params.config.resourceField]: { value: String(args.resource) },
        [params.config.eventNameField]: { value: '新規イベント' },
        [params.config.startDateTimeField]: {
          value: toKintoneDateValue(args.start, startFieldType, false)
        },
        [params.config.endDateTimeField]: {
          value: toKintoneDateValue(args.end, endFieldType, true)
        }
      };

      const createdRecordId = await createRecord(params.appId, createFields);
      if (!createdRecordId) {
        alert('イベント作成に失敗しました。');
        return;
      }

      await params.loadData();
      openRecord(createdRecordId, 'edit');
    },
    [
      params.appId,
      params.config.endDateTimeField,
      params.config.eventNameField,
      params.config.resourceField,
      params.config.startDateTimeField,
      params.creatable,
      params.fields,
      params.loadData,
      openRecord,
      params.shouldSuppressCreate
    ]
  );

  useEffect(
    () => () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    },
    []
  );

  return useMemo(() => {
    const contextMenu = new DayPilot.Menu({
      items: [
        {
          text: '詳細',
          onClick: (args) => {
            const recordId = String((args.source as DayPilot.Event).id());
            openRecord(recordId, 'detail');
          }
        },
        {
          text: '編集',
          onClick: (args) => {
            const recordId = String((args.source as DayPilot.Event).id());
            openRecord(recordId, 'edit');
          }
        },
        {
          text: '複製',
          onClick: (args) => {
            const recordId = String((args.source as DayPilot.Event).id());
            void handleEventDuplicate(recordId);
          }
        }
      ]
    });

    const isControlClickOnMac = (event: MouseEvent): boolean => {
      return event.ctrlKey && event.button === 0;
    };

    const showEventContextMenu = (eventSource: DayPilot.Event, originalEvent: MouseEvent): void => {
      appendDebugLog('showEventContextMenu start', {
        id: String(eventSource.id()),
        button: originalEvent.button,
        ctrlKey: originalEvent.ctrlKey,
        clientX: originalEvent.clientX,
        clientY: originalEvent.clientY
      });
      originalEvent.preventDefault();
      originalEvent.stopPropagation();
      try {
        contextMenu.show(eventSource);
        appendDebugLog('show(eventSource) success');
      } catch (error) {
        console.error('[kintone-daypilot] contextMenu.show(eventSource) に失敗しました', error);
        appendDebugLog('show(eventSource) failed', { error: String(error) });
      }
      // 環境差異で eventSource 指定が効かない場合、座標ベース表示へフォールバックする。
      try {
        contextMenu.show(originalEvent);
        appendDebugLog('show(originalEvent) success');
      } catch (error) {
        console.error('[kintone-daypilot] contextMenu.show(originalEvent) に失敗しました', error);
        appendDebugLog('show(originalEvent) failed', { error: String(error) });
      }
    };

    return {
      startDate: params.rangeStart,
      days: params.rangeDays,
      scale: 'Day',
      locale: 'ja-jp',
      timeHeaders: [
        { groupBy: 'Month', format: 'yyyy年M月' },
        { groupBy: 'Day', format: 'd' }
      ],
      rowHeaderWidth: 220,
      cellWidth: toNumberOrFallback(params.config.cellWidth, 36),
      heightSpec: 'Fixed',
      height: 620,
      floatingTimeHeaders: true,
      businessWeekends: true,
      onBeforeCellRender: (args: DayPilot.SchedulerBeforeCellRenderArgs) => {
        const day = args.cell.start.toString('yyyy-MM-dd');
        const dayOfWeek = args.cell.start.dayOfWeek();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const isHoliday = params.enableHolidays && params.holidays.has(day);

        if (isHoliday) {
          args.cell.properties.backColor = 'rgba(239, 68, 68, 0.16)';
          return;
        }
        if (isWeekend) {
          args.cell.properties.backColor = 'rgba(148, 163, 184, 0.18)';
        }
      },
      contextMenu,
      eventRightClickHandling: 'Enabled',
      onEventRightClick: (args: DayPilot.SchedulerEventRightClickArgs) => {
        appendDebugLog('onEventRightClick fired', {
          id: String(args.e.id()),
          button: args.originalEvent.button,
          ctrlKey: args.originalEvent.ctrlKey
        });
        args.preventDefault();
        showEventContextMenu(args.e, args.originalEvent);
      },
      onEventRightClicked: (args: DayPilot.SchedulerEventRightClickedArgs) => {
        appendDebugLog('onEventRightClicked fired', {
          id: String(args.e.id()),
          button: args.originalEvent.button,
          ctrlKey: args.originalEvent.ctrlKey
        });
        showEventContextMenu(args.e, args.originalEvent);
      },
      onEventClick: (args: DayPilot.SchedulerEventClickArgs) => {
        appendDebugLog('onEventClick fired', {
          id: String(args.e.id()),
          button: args.originalEvent.button,
          ctrlKey: args.originalEvent.ctrlKey,
          detail: args.originalEvent.detail
        });
        if (!isControlClickOnMac(args.originalEvent)) {
          return;
        }
        args.preventDefault();
        showEventContextMenu(args.e, args.originalEvent);
      },
      eventMoveHandling: params.editable ? 'Update' : 'Disabled',
      eventResizeHandling: params.editable ? 'Update' : 'Disabled',
      timeRangeSelectedHandling: params.creatable ? 'Enabled' : 'Disabled',
      resources: params.visibleResources,
      events: params.visibleEvents,
      onEventMove: (args: DayPilot.SchedulerEventMoveArgs) => {
        const recordId = String(args.e.id());
        if (!pendingMoveOriginRef.current[recordId]) {
          pendingMoveOriginRef.current[recordId] = {
            start: toComparableDateTime(args.e.start()),
            end: toComparableDateTime(args.e.end()),
            resource: String(args.e.resource())
          };
        }
      },
      onEventResize: (args: DayPilot.SchedulerEventResizeArgs) => {
        const recordId = String(args.e.id());
        if (!pendingResizeOriginRef.current[recordId]) {
          pendingResizeOriginRef.current[recordId] = {
            start: toComparableDateTime(args.e.start()),
            end: toComparableDateTime(args.e.end())
          };
        }
      },
      onEventClicked: (args: DayPilot.SchedulerEventClickedArgs) => {
        appendDebugLog('onEventClicked fired', {
          id: String(args.e.id()),
          detail: args.originalEvent.detail
        });
        if (isControlClickOnMac(args.originalEvent)) {
          return;
        }
        const recordId = String(args.e.id());
        if (args.originalEvent.detail >= 2) {
          if (clickTimerRef.current !== null) {
            window.clearTimeout(clickTimerRef.current);
            clickTimerRef.current = null;
          }
          openRecord(recordId, 'edit');
          return;
        }

        if (clickTimerRef.current !== null) {
          window.clearTimeout(clickTimerRef.current);
        }
        clickTimerRef.current = window.setTimeout(() => {
          openRecord(recordId, 'detail');
          clickTimerRef.current = null;
        }, 250);
      },
      onEventMoved: async (args: DayPilot.SchedulerEventMovedArgs) => {
        if (!params.editable) {
          return;
        }
        const recordId = String(args.e.id());
        const origin = pendingMoveOriginRef.current[recordId];
        delete pendingMoveOriginRef.current[recordId];

        if (
          !hasMoveChanged({
            oldStart: origin ? origin.start : toComparableDateTime(args.e.start()),
            oldEnd: origin ? origin.end : toComparableDateTime(args.e.end()),
            oldResource: origin ? origin.resource : String(args.e.resource()),
            newStart: toComparableDateTime(args.newStart),
            newEnd: toComparableDateTime(args.newEnd),
            newResource: String(args.newResource)
          })
        ) {
          return;
        }
        if (!window.confirm('イベント移動を保存しますか？')) {
          await params.loadData();
          return;
        }
        try {
          await handleEventUpdate(String(args.e.id()), args.newStart, args.newEnd, String(args.newResource));
        } catch (err) {
          console.error('[kintone-daypilot] 移動更新に失敗しました', err);
          alert('イベント移動の保存に失敗したため再読み込みします。');
          await params.loadData();
        }
      },
      onEventResized: async (args: DayPilot.SchedulerEventResizedArgs) => {
        if (!params.editable) {
          return;
        }
        const recordId = String(args.e.id());
        const origin = pendingResizeOriginRef.current[recordId];
        delete pendingResizeOriginRef.current[recordId];

        if (
          !hasResizeChanged({
            oldStart: origin ? origin.start : toComparableDateTime(args.e.start()),
            oldEnd: origin ? origin.end : toComparableDateTime(args.e.end()),
            newStart: toComparableDateTime(args.newStart),
            newEnd: toComparableDateTime(args.newEnd)
          })
        ) {
          return;
        }
        if (!window.confirm('イベント期間の変更を保存しますか？')) {
          await params.loadData();
          return;
        }
        try {
          await handleEventUpdate(String(args.e.id()), args.newStart, args.newEnd, String(args.e.resource()));
        } catch (err) {
          console.error('[kintone-daypilot] リサイズ更新に失敗しました', err);
          alert('イベント期間の保存に失敗したため再読み込みします。');
          await params.loadData();
        }
      },
      onTimeRangeSelected: (args: DayPilot.SchedulerTimeRangeSelectedArgs) => {
        void handleRangeCreate(args);
      }
    } satisfies DayPilot.SchedulerConfig;
  }, [
    handleEventDuplicate,
    handleEventUpdate,
    handleRangeCreate,
    openRecord,
    toComparableDateTime,
    params.config.cellWidth,
    params.creatable,
    params.editable,
    params.enableHolidays,
    params.holidays,
    params.loadData,
    params.rangeDays,
    params.rangeStart,
    params.visibleEvents,
    params.visibleResources
  ]);
}
