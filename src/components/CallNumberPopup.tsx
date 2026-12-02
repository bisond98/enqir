import { ChevronRight, Phone, X } from "lucide-react";

interface CallNumberPopupProps {
  number: string;
  onClose: () => void;
  /** Optional heading — the Calls page uses it for buyer numbers too. */
  heading?: string;
}

/**
 * Shared "Connect" number popup — a quiet, settings-style sheet: neutral type,
 * one list row holding the number as the tap target, and a light close button.
 */
const CallNumberPopup = ({ number, onClose, heading }: CallNumberPopupProps) => {
  const title = heading || "Seller's phone number";
  return (
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={title}
        className="w-full overflow-hidden rounded-t-[24px] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_40px_-12px_rgba(15,23,42,0.35)] sm:max-w-[360px] sm:rounded-[24px] sm:shadow-[0_24px_60px_-24px_rgba(15,23,42,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-neutral-200 sm:hidden" />

        <div className="flex items-start justify-between gap-4 px-5 pb-1 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">Connect</p>
            <h3 className="mt-1 truncate text-[17px] font-semibold leading-snug tracking-[-0.01em] text-neutral-900">
              {title}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="-mr-1.5 -mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          >
            <X className="h-[17px] w-[17px]" strokeWidth={2} />
          </button>
        </div>

        <div className="px-5 pb-5 pt-4">
          <a
            href={`tel:${number.replace(/[^\d+]/g, '')}`}
            className="group flex items-center gap-3 rounded-2xl bg-neutral-50 px-3.5 py-3.5 ring-1 ring-inset ring-neutral-200/80 transition-colors hover:bg-neutral-100"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-700 ring-1 ring-inset ring-neutral-200">
              <Phone className="h-[15px] w-[15px]" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1 truncate text-[20px] font-semibold tracking-[0.01em] text-neutral-900 [font-variant-numeric:tabular-nums]">
              {number}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300 transition-colors group-hover:text-neutral-400" strokeWidth={2.2} />
          </a>
          <p className="mt-3 px-1 text-[12px] leading-relaxed text-neutral-400">
            Tap the number to call from your phone app.
          </p>
        </div>
      </div>
    </div>
  );
};

export default CallNumberPopup;
