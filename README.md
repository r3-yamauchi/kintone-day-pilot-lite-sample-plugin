# kintone DayPilot Lite リソーススケジューラープラグイン

[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/r3-yamauchi/kintone-day-pilot-lite-sample-plugin)

kintone のレコード一覧画面に [DayPilot Lite](https://javascript.daypilot.org/open-source/) を用いたリソーススケジューラーを表示するプラグインです。

<!-- markdownlint-disable MD033 -->
<img height="500" src="docs/images/kintone-day-pilot-lite-sample-plugin.png" alt="DayPilot Lite によるリソーススケジューラー" style="margin-bottom: 1.6rem;" />
<!-- markdownlint-enable MD033 -->

- 行: リソース（人/設備/会議室など）
- 列: 日単位（1か月 or 2か月表示）
- バー: kintone レコード

## 主な機能

- 一覧画面上部へのスケジューラー表示
- 一覧の絞り込み条件（`getQueryCondition()`）に連動した表示
- 期間切替（1か月/2か月）、前へ/今日へ/次へナビゲーション
- 表示中のリソース件数・イベント件数の表示
- イベント操作
  - クリック: 詳細画面を新規タブで開く
  - ダブルクリック: 編集画面を新規タブで開く
  - 右クリックメニュー: `詳細` / `編集` / `複製`
- ドラッグ操作（設定で有効化）
  - イベント移動/リサイズによるレコード更新
  - 空き範囲ドラッグによる新規レコード作成
- 休日表示（設定で有効化）
  - 土日色分け
  - 日本の祝日（holidays-jp API）色分け
- 色フィールドによるイベント色反映（`#RGB` / `#RRGGBB`）

## 動作前提

- kintone（PC版）
- Node.js 20 以上（開発時）

## 設定項目

### 必須

- `resourceField`: リソースフィールド
- `eventNameField`: イベント名フィールド
- `startDateTimeField`: 開始日時フィールド
- `endDateTimeField`: 終了日時フィールド

### 任意

- `descriptionField`: ツールチップ補助情報
- `colorField`: イベント色
- `viewMode`: 初期表示期間（`Month` / `TwoMonths`）
- `cellWidth`: セル幅（`20`〜`120`、既定値 `36`）
- `cellHeight`: 行高さ（`24`〜`80`、既定値 `36`）
- `enableEventEdit`: ドラッグ編集を有効化
- `enableEventCreate`: ドラッグ作成を有効化
- `enableHolidays`: 日本の祝日表示を有効化

### 保存時バリデーション

- 必須項目が未設定の場合は保存不可

## 既知の制約

- モバイル版は未対応（`manifest.mobile` は空）
- 祝日表示を有効にすると `https://holidays-jp.github.io/api/v1/{year}/date.json` にアクセス

## 開発

### セットアップ

```bash
npm install
npm run keygen
```

### ビルド

```bash
npm run build:webpack
npm run build
```

- `npm run build` で `dist/plugin.zip` を生成します。

### テスト

```bash
npm test
npm run test:watch
```

現状のユニットテスト対象:

- `src/utils/dateHelper.test.ts`
- `src/utils/dataConverter.test.ts`
- `src/utils/validator.test.ts`
- `src/utils/schedulerInteractionHelper.test.ts`

### 開発時コマンド

```bash
npm run develop
npm run upload
```

## ライセンス

- このプロジェクト: Apache License 2.0
- [DayPilot Lite](https://javascript.daypilot.org/open-source/) for React: Apache License 2.0
