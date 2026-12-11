import React from 'react';
import { X } from 'lucide-react';
import { FormField } from './FormField';

export interface DatePickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
  clearable?: boolean;
  onClear?: () => void;
}

export const DatePicker = React.forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      label,
      error,
      helperText,
      clearable = true,
      onClear,
      value,
      onChange,
      name,
      id,
      required,
      disabled,
      className = '',
      ...props
    },
    ref,
  ) => {
    const fieldId = id || name;
    const hasValue = Boolean(value && String(value).length > 0);

    const handleClear = () => {
      if (onClear) {
        onClear();
        return;
      }
      if (onChange) {
        onChange({ target: { value: '', name: name || '' } } as React.ChangeEvent<HTMLInputElement>);
      }
    };

    return (
      <FormField label={label} name={fieldId} required={required} error={error} helperText={helperText}>
        <div
          className={`flex items-center w-full min-h-[44px] rounded-control border bg-white transition-colors focus-within:ring-2 focus-within:ring-brand-secondary/30 focus-within:border-brand-primary ${
            disabled ? 'bg-brand-light cursor-not-allowed' : ''
          } ${error ? 'border-[#B91C1C]' : 'border-brand-border'}`}
        >
          <input
            ref={ref}
            id={fieldId}
            name={name}
            type="date"
            value={value}
            onChange={onChange}
            required={required}
            disabled={disabled}
            className={`flex-1 min-w-0 bg-transparent px-3 py-2 text-sm text-brand-text focus:outline-none disabled:cursor-not-allowed ${className}`}
            {...props}
          />
          {clearable && hasValue && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={`Clear ${label || 'date'}`}
              title={`Clear ${label || 'date'}`}
              className="px-2.5 min-h-[42px] flex items-center justify-center text-brand-muted hover:text-brand-primary border-l border-brand-border/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </FormField>
    );
  },
);

DatePicker.displayName = 'DatePicker';
