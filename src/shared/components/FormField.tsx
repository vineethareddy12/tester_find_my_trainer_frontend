import React from 'react';

export interface FormFieldProps {
  label?: string;
  name?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  required = false,
  error,
  helperText,
  children,
  className = '',
}) => {
  return (
    <div className={`fmt-field flex flex-col gap-1.5 w-full min-w-0 ${className}`}>
      {label && (
        <label
          htmlFor={name}
          className="text-[13px] font-medium text-brand-text leading-tight"
        >
          {label}
          {required && <span className="text-brand-secondary ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert" id={name ? `${name}-error` : undefined}>
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-brand-muted" id={name ? `${name}-help` : undefined}>{helperText}</p>
      ) : null}
    </div>
  );
};
