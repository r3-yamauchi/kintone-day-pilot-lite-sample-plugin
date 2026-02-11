/**
 * where: src/components/ConfigFields.tsx
 * what: 設定画面の汎用入力コンポーネント
 * why: Config 本体の責務を軽くし、再利用性を上げるため
 */

import React from 'react';
import { KintoneField } from '../types';

interface FieldSelectProps {
  label: string;
  required: boolean;
  value: string;
  onChange: (value: string) => void;
  options: KintoneField[];
  allowEmpty?: boolean;
}

export const FieldSelect: React.FC<FieldSelectProps> = ({
  label,
  required,
  value,
  onChange,
  options,
  allowEmpty = false
}) => {
  return (
    <div className="config-field">
      <label className="config-label">
        {required && <span className="config-required">*</span>}
        {label}
      </label>
      <select className="config-select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{allowEmpty ? '-- 使用しない --' : '-- 選択してください --'}</option>
        {options.map((field) => (
          <option key={field.code} value={field.code}>
            {field.label} ({field.code})
          </option>
        ))}
      </select>
    </div>
  );
};

interface NumberInputProps {
  label: string;
  value: string;
  min: number;
  max: number;
  onChange: (value: string) => void;
}

export const NumberInput: React.FC<NumberInputProps> = ({ label, value, min, max, onChange }) => {
  return (
    <div className="config-field">
      <label className="config-label">{label}</label>
      <input
        className="config-input"
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};
