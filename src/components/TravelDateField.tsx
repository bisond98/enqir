import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export interface TravelDateFieldProps {
  label: string;
  value: Date | null;
  onChange: (d: Date | null) => void;
  minDate?: Date | null;
  dark?: boolean;
}

export const TravelDateField = ({ label, value, onChange, minDate, dark }: TravelDateFieldProps) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type="button"
        aria-label={`Select ${label.toLowerCase()} date`}
        className={`w-full flex items-center justify-between gap-2 rounded-full h-12 sm:h-14 pl-5 pr-3 text-left border-2 transition-all duration-200 focus:outline-none ${value
          ? 'border-blue-700 bg-gradient-to-r from-blue-600 to-blue-700 text-white'
          : dark
            ? 'border-red-700 bg-red-600 text-white hover:bg-red-700'
            : 'border-black bg-gradient-to-b from-white to-slate-50 text-black hover:to-slate-100'}`}
      >
        <span className="flex min-w-0 flex-col leading-tight">
          <span className={`text-[9px] font-semibold uppercase tracking-wide ${value ? 'text-white/75' : dark ? 'text-white/75' : 'text-slate-900'}`}>{label}</span>
          <span className="truncate text-xs sm:text-sm font-bold">{value ? format(value, 'dd MMM yyyy') : ''}</span>
        </span>
        <span className={`flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full ${value ? 'bg-white text-black' : dark ? 'bg-white text-black' : 'bg-black text-white'}`}>
          <CalendarIcon className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </button>
    </PopoverTrigger>
    <PopoverContent className="w-auto p-0" align="start">
      <Calendar
        mode="single"
        selected={value ?? undefined}
        defaultMonth={value ?? undefined}
        onSelect={(d) => onChange(d ?? null)}
        disabled={(date) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const check = new Date(date);
          check.setHours(0, 0, 0, 0);
          if (check < today) return true;
          if (minDate) {
            const min = new Date(minDate);
            min.setHours(0, 0, 0, 0);
            if (check < min) return true;
          }
          return false;
        }}
        showOutsideDays={false}
        className="rounded-md border"
      />
    </PopoverContent>
  </Popover>
);
