import React from 'react';
import { Search, X } from 'lucide-react';

export interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}) => {
  return (
    <div className={`fmt-searchbar relative w-full ${className}`}>
      <Search className="h-4 w-4 text-brand-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        name="search-filter"
        autoComplete="new-password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        placeholder={placeholder}
        className="w-full min-h-[44px] rounded-control border border-brand-border bg-white pl-9 pr-9 py-2 text-sm text-brand-text placeholder:text-brand-placeholder focus:outline-none focus:ring-2 focus:ring-brand-secondary/30 focus:border-brand-primary"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-brand-muted hover:text-brand-primary"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
