import React from 'react';

export interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, id, name, className = '', ...props }, ref) => {
    const fieldId = id || name;
    return (
      <label
        htmlFor={fieldId}
        className={`inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm text-brand-text select-none ${className}`}
      >
        <input
          ref={ref}
          id={fieldId}
          name={name}
          type="checkbox"
          className="h-4 w-4 rounded border-brand-border text-brand-primary focus:ring-brand-secondary accent-brand-primary"
          {...props}
        />
        <span>{label}</span>
      </label>
    );
  },
);

Checkbox.displayName = 'Checkbox';
