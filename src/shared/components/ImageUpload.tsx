import React, { useRef } from 'react';
import { Camera } from 'lucide-react';
import { Avatar } from './Avatar';
import { FormField } from './FormField';

export interface ImageUploadProps {
  label?: string;
  previewUrl?: string | null;
  name?: string;
  disabled?: boolean;
  onImageSelect: (file: File) => void;
  error?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  label = 'Profile Photo',
  previewUrl,
  name = 'User',
  onImageSelect,
  disabled = false,
  error,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <FormField label={label} error={error}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <Avatar src={previewUrl} name={name} size="xl" />
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-control border border-brand-border bg-white hover:bg-brand-light text-sm font-medium text-brand-primary"
          >
            <Camera className="h-4 w-4" />
            <span>Upload Photo</span>
          </button>
          <p className="text-xs text-brand-muted">JPG, PNG or WebP (max 5 MB)</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          disabled={disabled}
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImageSelect(file);
          e.currentTarget.value = '';
          }}
        />
      </div>
    </FormField>
  );
};
