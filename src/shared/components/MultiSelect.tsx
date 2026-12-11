import React from 'react';
import { Autocomplete, Chip, TextField } from '@mui/material';
import { FormField } from './FormField';
import { SelectOption } from './Select';

export interface MultiSelectProps {
  label?: string;
  name?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  value: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  creatable?: boolean;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  label,
  name,
  required,
  error,
  helperText,
  options,
  value,
  onChange,
  placeholder = 'Select options...',
  creatable = false,
}) => {
  const optionMap = new Map(options.map((o) => [o.value, o]));
  const selectedValues = value.map((v) => optionMap.get(v) ?? { label: v, value: v });

  return (
    <FormField label={label} name={name} required={required} error={error} helperText={helperText}>
      <Autocomplete<SelectOption | string, true, false, boolean>
        multiple
        freeSolo={creatable}
        size="small"
        options={options}
        value={selectedValues}
        getOptionLabel={(opt) => (typeof opt === 'string' ? opt : opt.label)}
        isOptionEqualToValue={(opt, val) => {
          const optVal = typeof opt === 'string' ? opt : opt.value;
          const valVal = typeof val === 'string' ? val : val.value;
          return optVal.toLowerCase() === valVal.toLowerCase();
        }}
        onChange={(_e, next) => {
          const seen = new Set<string>();
          const normalized: string[] = [];
          for (const item of next) {
            const raw = (typeof item === 'string' ? item : item.value).trim();
            if (!raw) continue;
            const key = raw.toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              normalized.push(raw);
            }
          }
          onChange(normalized);
        }}
        renderTags={(tagValue, getTagProps) =>
          tagValue.map((option, index) => {
            const { key, ...rest } = getTagProps({ index });
            const chipLabel = typeof option === 'string' ? option : option.label;
            return (
              <Chip
                key={key}
                label={chipLabel}
                size="small"
                sx={{ bgcolor: '#E2ECFF', color: '#194EDD', fontWeight: 500 }}
                {...rest}
              />
            );
          })
        }
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={value.length === 0 ? placeholder : ''}
            error={Boolean(error)}
            sx={{
              '& .MuiOutlinedInput-root': {
                minHeight: '44px',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                '& fieldset': { borderColor: error ? '#B91C1C' : '#E8DADA' },
              },
            }}
          />
        )}
      />
    </FormField>
  );
};
