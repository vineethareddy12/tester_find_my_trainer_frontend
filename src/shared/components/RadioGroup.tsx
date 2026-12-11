import React from 'react';
import { FormField } from './FormField';
import { SelectOption } from './Select';

export interface RadioGroupProps {
  label?: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  error?: string;
  required?: boolean;
  direction?: 'vertical' | 'horizontal';
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  label,
  name,
  value,
  onChange,
  options,
  error,
  required,
  direction = 'vertical',
}) => {
  return (
    <FormField label={label} name={name} required={required} error={error}>
      <div
        className={`flex ${
          direction === 'horizontal' ? 'flex-col sm:flex-row sm:flex-wrap gap-3' : 'flex-col gap-2'
        }`}
      >
        {options.map((opt) => (
          <label
            key={opt.value}
            className={`inline-flex items-center gap-2.5 min-h-[44px] px-3 py-2 rounded-control border cursor-pointer transition-colors text-sm ${
              value === opt.value
                ? 'border-brand-primary bg-brand-light text-brand-primary font-medium'
                : 'border-brand-border bg-white text-brand-text hover:bg-brand-hover'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={(e) => onChange(e.target.value)}
              className="accent-brand-primary"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </FormField>
  );
};
