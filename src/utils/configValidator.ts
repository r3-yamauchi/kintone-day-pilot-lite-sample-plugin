/**
 * where: src/utils/configValidator.ts
 * what: 設定画面専用の保存前検証
 * why: 保存前の軽量な整合チェックを一元化するため
 */

export async function validateColorFieldValues(
  _appId: number,
  colorFieldCode: string | undefined
): Promise<{ valid: boolean; message?: string }> {
  // 仕様変更: colorField の実データ検査は行わない。
  // colorField が指定されていても常に保存を許可する。
  void colorFieldCode;
  return { valid: true };
}
