/**
 * where: src/utils/configValidator.test.ts
 * what: configValidator の単体テスト
 * why: colorField 検査を無効化した仕様の退行を防ぐため
 */

import { describe, expect, it } from 'vitest';
import { validateColorFieldValues } from './configValidator';

describe('validateColorFieldValues', () => {
  it('colorField 指定の有無に関係なく常に valid=true を返す', async () => {
    await expect(validateColorFieldValues(1, undefined)).resolves.toEqual({ valid: true });
    await expect(validateColorFieldValues(1, '')).resolves.toEqual({ valid: true });
    await expect(validateColorFieldValues(1, 'color')).resolves.toEqual({ valid: true });
  });
});
