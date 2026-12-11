import React, { useRef } from 'react';
import { Upload } from 'lucide-react';
import { FormField } from './FormField';

export interface FileUploadProps {
  label?: string;
  accept?: string;
  helperText?: string;
  error?: string;
  required?: boolean;
  fileName?: string;
  disabled?: boolean;
  onFileSelect: (file: File) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept,
  helperText,
  error,
  required,
  fileName,
  onFileSelect,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <FormField label={label} required={required} error={error} helperText={helperText}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="w-full min-h-[84px] rounded-card border border-dashed border-brand-border bg-brand-light/60 hover:bg-brand-light px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center transition-colors"
      >
        <Upload className="h-5 w-5 text-brand-primary" />
        <span className="text-sm font-medium text-brand-text break-all">
          {fileName || 'Click to choose a file'}
        </span>
        <span className="text-xs text-brand-muted">{accept || 'Supported documents'}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        disabled={disabled}
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
          e.currentTarget.value = '';
        }}
      />
    </FormField>
  );
};
