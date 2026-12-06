import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { YEAR_OPTIONS } from '@/constants/years';

/** Sentinel option that swaps the picker for a typing box. */
const TYPE_YEAR = '__type_year__';

type YearPickerProps = {
  value: string;
  onChange: (value: string) => void;
  /** Classes shared by the select and the typed box; `picked` = has a value. */
  className: (picked: boolean) => string;
  wrapperClassName?: string;
  chevronClassName?: string;
  placeholder?: string;
  ariaLabel?: string;
};

/**
 * Year control: a native dropdown of years whose first pick is "Type year",
 * which hands the seller a 4-digit box for a year the list does not carry.
 */
export function YearPicker({
  value,
  onChange,
  className,
  wrapperClassName = 'relative',
  chevronClassName = 'right-3 h-4 w-4',
  placeholder = 'Year',
  ariaLabel = 'Year',
}: YearPickerProps) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typing) inputRef.current?.focus();
  }, [typing]);

  // Saves what was typed but stays in the input: only emptying the box goes
  // back to the list.
  const commit = () => {
    const digits = draft.replace(/\D/g, '').slice(0, 4);
    onChange(digits.length === 4 ? digits : '');
  };

  const picked = typing ? draft.length > 0 : value.length > 0;

  return (
    <div className={wrapperClassName}>
      {typing ? (
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={draft}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
            setDraft(digits);
            // Deleting the last digit drops back to the list, so the box never
            // sits there empty waiting for input.
            if (!digits) {
              onChange('');
              setTyping(false);
              return;
            }
            onChange(digits.length === 4 ? digits : '');
          }}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') setTyping(false);
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className={className(picked)}
        />
      ) : (
        <select
          value={YEAR_OPTIONS.includes(value) ? value : ''}
          onChange={(e) => {
            if (e.target.value === TYPE_YEAR) {
              setDraft('');
              setTyping(true);
              return;
            }
            onChange(e.target.value);
          }}
          aria-label={ariaLabel}
          className={className(picked)}
        >
          <option value="">{placeholder}</option>
          <option value={TYPE_YEAR}>Type</option>
          {YEAR_OPTIONS.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      )}
      {/* No arrow while typing: the box is a plain input until it is filled. */}
      {!typing && (
        <ChevronDown
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 ${chevronClassName} ${picked ? 'text-white' : 'text-gray-600'}`}
        />
      )}
    </div>
  );
}
