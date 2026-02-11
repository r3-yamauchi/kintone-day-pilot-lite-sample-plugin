/**
 * where: src/desktop.tsx
 * what: 一覧画面エントリーポイント（Scheduler版）
 * why: kintone レコード一覧に DayPilot Scheduler を挿入するため
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { Scheduler } from './components/Scheduler';
import { PluginConfig } from './types';
import { validateRequiredConfig } from './utils/validator';

(() => {
  'use strict';

  const PLUGIN_ID = window.kintone.$PLUGIN_ID;
  if (!PLUGIN_ID) {
    console.error('[kintone-daypilot] プラグインIDが取得できませんでした。');
    return;
  }

  const config = window.kintone.plugin.app.getConfig(PLUGIN_ID) as PluginConfig;
  const validation = validateRequiredConfig(config);
  if (!validation.valid) {
    console.warn('[kintone-daypilot] 設定未完了のため描画をスキップします。', validation.message);
    return;
  }

  window.kintone.events.on('app.record.index.show', (event) => {
    const existingContainer = document.getElementById('daypilot-scheduler-wrapper');
    if (existingContainer) {
      existingContainer.remove();
    }

    const recordListTable = document.querySelector('.recordlist-gaia') || document.querySelector('.recordlist');
    if (!recordListTable || !recordListTable.parentElement) {
      console.error('[kintone-daypilot] 一覧テーブル要素が見つかりませんでした。');
      return event;
    }

    const appId = window.kintone.app.getId();
    if (!appId) {
      console.error('[kintone-daypilot] アプリIDが取得できませんでした。');
      return event;
    }

    const container = document.createElement('div');
    container.id = 'daypilot-scheduler-wrapper';
    recordListTable.parentElement.insertBefore(container, recordListTable);

    const queryCondition = window.kintone.app.getQueryCondition() || '';

    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <Scheduler appId={appId} config={config} queryCondition={queryCondition} />
      </React.StrictMode>
    );

    return event;
  });
})();
