/**
 * where: src/types/index.ts
 * what: DayPilot Scheduler プラグイン用の型定義
 * why: 設定値・kintone API応答・Scheduler表示データを型安全に扱うため
 */

/**
 * プラグイン設定の型定義
 * kintone の設定値は文字列として保存されるため、数値/真偽値も string で保持する。
 */
export interface PluginConfig {
  // 必須フィールド
  resourceField: string;
  eventNameField: string;
  startDateTimeField: string;
  endDateTimeField: string;

  // オプションフィールド
  descriptionField?: string;
  colorField?: string;

  // 表示オプション
  viewMode?: 'Month' | 'TwoMonths';
  cellWidth?: string;
  cellHeight?: string;
  enableHolidays?: string;

  // 機能オプション
  enableEventEdit?: string;
  enableEventCreate?: string;
}

/**
 * kintone レコードフィールドの最小表現
 */
export interface KintoneFieldValue {
  type?: string;
  value: unknown;
}

/**
 * kintone レコードの型定義
 */
export interface KintoneRecord {
  $id: { value: string };
  [key: string]: KintoneFieldValue;
}

/**
 * DayPilot Scheduler イベント型
 */
export interface SchedulerEvent {
  id: string;
  text: string;
  start: string;
  end: string;
  resource: string;
  line?: number;
  barColor?: string;
  toolTip?: string;
  cssClass?: string;
  _recordId: string;
}

/**
 * DayPilot Scheduler リソース型
 */
export interface SchedulerResource {
  id: string;
  name: string;
  height?: number;
}

/**
 * kintone フィールド情報の型
 */
export interface KintoneField {
  code: string;
  label: string;
  type: string;
}

/**
 * 日付レンジ情報
 */
export interface DateRange {
  start: string;
  end: string;
}

/**
 * グローバル kintone オブジェクトの最小型拡張
 */
declare global {
  interface Window {
    kintone: {
      plugin: {
        app: {
          getConfig: (pluginId: string) => Partial<PluginConfig>;
          setConfig: (config: PluginConfig, callback?: () => void) => void;
        };
        getId?: () => string;
      };
      app: {
        getId: () => number | null;
        getQuery: () => string;
        getQueryCondition: () => string;
      };
      api: (
        url: string,
        method: string,
        params: Record<string, unknown>
      ) => Promise<{
        records?: KintoneRecord[];
        properties?: Record<string, KintoneField>;
        [key: string]: unknown;
      }>;
      events: {
        on: (
          event: string | string[],
          handler: (event: Record<string, unknown>) => Record<string, unknown> | void
        ) => void;
      };
      $PLUGIN_ID?: string;
    };
  }
}

export {};
