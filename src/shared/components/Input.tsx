import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FormField } from './FormField';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, name, id, required, type, className = '', ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id || name || generatedId;
    const isPassword = type === 'password';
    const [showPassword, setShowPassword] = useState(false);
    const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <FormField label={label} name={inputId} required={required} error={error} helperText={helperText}>
        <div className="relative flex items-center w-full">
          {leftIcon && (
            <span className="absolute left-3 text-brand-muted pointer-events-none flex items-center">
              {leftIcon}
            </span>
          )}
          <input
            data-fmt-control
            ref={ref}
            id={inputId}
            name={name}
            type={effectiveType}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={inputId ? (error ? `${inputId}-error` : helperText ? `${inputId}-help` : undefined) : undefined}
            className={`w-full min-h-[44px] rounded-control border bg-white px-3 py-2 text-sm text-brand-text placeholder:text-brand-placeholder transition-colors focus:outline-none focus:ring-2 focus:ring-brand-secondary/30 focus:border-brand-primary disabled:bg-brand-light disabled:cursor-not-allowed ${
              leftIcon ? 'pl-9' : ''
            } ${isPassword ? 'pr-10' : ''} ${
              error ? 'border-[#B91C1C]' : 'border-brand-border'
            } ${className}`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-control text-brand-muted hover:text-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
      </FormField>
    );
  },
);

Input.displayName = 'Input';
