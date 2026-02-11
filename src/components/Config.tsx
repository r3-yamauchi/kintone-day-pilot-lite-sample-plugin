/**
 * where: src/components/Config.tsx
 * what: DayPilot Scheduler 向けプラグイン設定画面
 * why: フィールドマッピングと表示/編集オプションを管理するため
 */

import React, { useEffect, useMemo, useState } from 'react';
import { KintoneField, PluginConfig } from '../types';
import { fetchFields, filterFieldsByType } from '../utils/kintoneApi';
import { validateColorFieldValues } from '../utils/configValidator';
import { validateRequiredConfig } from '../utils/validator';
import { FieldSelect, NumberInput } from './ConfigFields';

interface ConfigProps {
  pluginId: string;
}

const DEFAULT_CONFIG: PluginConfig = {
  resourceField: '',
  eventNameField: '',
  startDateTimeField: '',
  endDateTimeField: '',
  descriptionField: '',
  colorField: '',
  viewMode: 'Month',
  cellWidth: '36',
  cellHeight: '36',
  enableHolidays: 'false',
  enableEventEdit: 'false',
  enableEventCreate: 'false'
};

export const Config: React.FC<ConfigProps> = ({ pluginId }) => {
  const [config, setConfig] = useState<PluginConfig>(DEFAULT_CONFIG);
  const [fields, setFields] = useState<Record<string, KintoneField>>({});
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const load = async () => {
      try {
        const appId = window.kintone.app.getId();
        if (!appId) {
          alert('アプリIDが取得できませんでした。');
          return;
        }

        const existing = window.kintone.plugin.app.getConfig(pluginId);
        setConfig({ ...DEFAULT_CONFIG, ...existing });

        const fetchedFields = await fetchFields(appId);
        setFields(fetchedFields);
      } catch (err) {
        console.error('[kintone-daypilot] 設定画面初期化に失敗しました', err);
        alert('設定画面の初期化に失敗しました。再読み込みしてください。');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [pluginId]);

  const resourceCandidates = useMemo(
    () =>
      filterFieldsByType(fields, [
        'SINGLE_LINE_TEXT',
        'MULTI_LINE_TEXT',
        'RICH_TEXT',
        'DROP_DOWN',
        'RADIO_BUTTON'
      ]),
    [fields]
  );

  const eventNameCandidates = useMemo(
    () => filterFieldsByType(fields, ['SINGLE_LINE_TEXT', 'MULTI_LINE_TEXT', 'RICH_TEXT']),
    [fields]
  );

  const dateCandidates = useMemo(
    () => filterFieldsByType(fields, ['DATE', 'DATETIME']),
    [fields]
  );

  const descriptionCandidates = useMemo(
    () => filterFieldsByType(fields, ['SINGLE_LINE_TEXT', 'MULTI_LINE_TEXT', 'RICH_TEXT']),
    [fields]
  );

  const colorCandidates = useMemo(
    () => filterFieldsByType(fields, ['SINGLE_LINE_TEXT', 'DROP_DOWN', 'RADIO_BUTTON']),
    [fields]
  );

  const handleSave = async () => {
    const result = validateRequiredConfig(config);
    if (!result.valid) {
      alert(result.message);
      return;
    }

    const appId = window.kintone.app.getId();
    if (!appId) {
      alert('アプリIDが取得できませんでした。');
      return;
    }

    const colorValidation = await validateColorFieldValues(appId, config.colorField);
    if (!colorValidation.valid) {
      alert(colorValidation.message);
      return;
    }

    window.kintone.plugin.app.setConfig(config, () => {
      alert('設定を保存しました。');
      window.location.href = `/k/admin/app/flow?app=${window.kintone.app.getId()}`;
    });
  };

  const handleCancel = () => {
    window.location.href = `/k/admin/app/flow?app=${window.kintone.app.getId()}`;
  };

  if (loading) {
    return <div className="config-loading">読み込み中...</div>;
  }

  return (
    <div className="config-container">
      <div className="config-section">
        <div className="config-buttons">
          <button type="button" className="config-button config-button-save" onClick={() => void handleSave()}>
            保存
          </button>
          <button type="button" className="config-button config-button-cancel" onClick={handleCancel}>
            キャンセル
          </button>
        </div>

        <div className="config-checkbox-row">
          <div className="config-checkbox-item">
            <label className="config-label-inline">
              <input
                type="checkbox"
                checked={config.enableEventEdit === 'true'}
                onChange={(e) => setConfig({ ...config, enableEventEdit: e.target.checked ? 'true' : 'false' })}
              />
              チャートのドラッグによるレコード更新を可能にする
            </label>
          </div>
          <div className="config-checkbox-item">
            <label className="config-label-inline">
              <input
                type="checkbox"
                checked={config.enableEventCreate === 'true'}
                onChange={(e) => setConfig({ ...config, enableEventCreate: e.target.checked ? 'true' : 'false' })}
              />
              チャートのドラッグによる新規レコード作成を可能にする
            </label>
          </div>
          <div className="config-checkbox-item">
            <label className="config-label-inline">
              <input
                type="checkbox"
                checked={config.enableHolidays === 'true'}
                onChange={(e) => setConfig({ ...config, enableHolidays: e.target.checked ? 'true' : 'false' })}
              />
              日本の祝日を休日として表示する
            </label>
            <p className="config-help">
              チェックを入れると、チャートを表示する度に https://holidays-jp.github.io/api/v1 へアクセスし、日本の祝日データを取得して休日として表示します。
            </p>
          </div>
        </div>

        <h2 className="config-subtitle">フィールド設定（必須）</h2>
        <FieldSelect
          label="リソースフィールド"
          required={true}
          value={config.resourceField}
          onChange={(value) => setConfig({ ...config, resourceField: value })}
          options={resourceCandidates}
        />
        <FieldSelect
          label="イベント名フィールド"
          required={true}
          value={config.eventNameField}
          onChange={(value) => setConfig({ ...config, eventNameField: value })}
          options={eventNameCandidates}
        />
        <FieldSelect
          label="開始日時フィールド"
          required={true}
          value={config.startDateTimeField}
          onChange={(value) => setConfig({ ...config, startDateTimeField: value })}
          options={dateCandidates}
        />
        <FieldSelect
          label="終了日時フィールド"
          required={true}
          value={config.endDateTimeField}
          onChange={(value) => setConfig({ ...config, endDateTimeField: value })}
          options={dateCandidates}
        />

        <h2 className="config-subtitle">オプションフィールド</h2>
        <FieldSelect
          label="説明フィールド"
          required={false}
          value={config.descriptionField || ''}
          onChange={(value) => setConfig({ ...config, descriptionField: value })}
          options={descriptionCandidates}
          allowEmpty={true}
        />
        <FieldSelect
          label="色フィールド（#RRGGBB）"
          required={false}
          value={config.colorField || ''}
          onChange={(value) => setConfig({ ...config, colorField: value })}
          options={colorCandidates}
          allowEmpty={true}
        />

        <h2 className="config-subtitle">表示設定</h2>
        <div className="config-grid">
          <div className="config-field">
            <label className="config-label">表示期間</label>
            <select
              className="config-select"
              value={config.viewMode || 'Month'}
              onChange={(e) => setConfig({ ...config, viewMode: e.target.value as PluginConfig['viewMode'] })}
            >
              <option value="Month">1か月</option>
              <option value="TwoMonths">2か月</option>
            </select>
          </div>
          <NumberInput
            label="セル幅(px)"
            value={config.cellWidth || '36'}
            min={20}
            max={120}
            onChange={(value) => setConfig({ ...config, cellWidth: value })}
          />
          <NumberInput
            label="行高さ(px)"
            value={config.cellHeight || '36'}
            min={24}
            max={80}
            onChange={(value) => setConfig({ ...config, cellHeight: value })}
          />
        </div>
      </div>
    </div>
  );
};
