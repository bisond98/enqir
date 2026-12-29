import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import type { MapLocationPickerProps } from "./MapLocationPicker";

/**
 * MapLocationPickerLazy — drop-in lazy wrapper for MapLocationPicker.
 *
 * The real picker (react-leaflet + Leaflet, ~173 kB chunk) is fetched on
 * demand the first time the picker opens, instead of being bundled into
 * every page that has a location field (EnquiryWall, PostEnquiry,
 * Marketplace, CreateListing). All props are forwarded unchanged, so
 * behavior is identical.
 *
 * Unlike a bare React.lazy wrapper this one:
 * - shares one cached load promise, so preloading on intent makes the first
 *   open instant;
 * - shows an immediate lightweight loading sheet while the chunk arrives
 *   (a bare Suspense fallback of null looked like the click did nothing);
 * - retries a failed load instead of staying stuck.
 */

type PickerComponent = ComponentType<MapLocationPickerProps>;

let pickerPromise: Promise<PickerComponent> | null = null;

const loadMapLocationPicker = (): Promise<PickerComponent> => {
  if (!pickerPromise) {
    pickerPromise = import("./MapLocationPicker")
      .then((m) => m.MapLocationPicker)
      .catch((error) => {
        pickerPromise = null; // allow a later retry
        throw error;
      });
  }
  return pickerPromise;
};

/** Warm the Leaflet picker chunk before the user opens it. Safe to call often. */
export const preloadMapLocationPicker = (): void => {
  loadMapLocationPicker().catch(() => {});
};

/** Stale-bundle recovery: only a missing chunk after a deploy triggers a reload. */
const reloadIfStaleChunk = (error: unknown): void => {
  const message = error instanceof Error ? error.message : String(error || "");
  if (!/dynamically imported module|importing a module script failed|Loading chunk/i.test(message)) return;
  try {
    const RELOAD_FLAG = "enqir_chunk_reload_at";
    const last = parseInt(localStorage.getItem(RELOAD_FLAG) || "0", 10);
    if (Date.now() - last < 15_000) return;
    localStorage.setItem(RELOAD_FLAG, String(Date.now()));
    window.location.reload();
  } catch {
    // ignore storage/refresh failures
  }
};

function PickerLoadingOverlay({
  failed,
  onRetry,
  onClose,
}: {
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={failed ? "Map could not load" : "Loading map"}
    >
      <div className="w-full max-w-sm rounded-t-2xl border-2 border-black bg-white p-5 text-center shadow-2xl sm:rounded-2xl">
        {failed ? (
          <>
            <p className="text-sm font-bold text-gray-900">Map could not load</p>
            <p className="mt-1 text-xs text-gray-500">Check your connection and try again.</p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="h-11 w-full rounded-xl bg-blue-600 text-sm font-bold text-white active:bg-blue-700"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-11 w-full rounded-xl border border-slate-300 text-sm font-bold text-gray-900 active:bg-slate-50"
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-3">
            <span
              aria-hidden="true"
              className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"
            />
            <p className="text-sm font-bold text-gray-900">Opening map…</p>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export const MapLocationPickerLazy = (props: MapLocationPickerProps) => {
  const { open } = props;
  // Only mount the picker when opened at least once; keeps closed pickers
  // from fetching the Leaflet chunk.
  const [hasOpened, setHasOpened] = useState(false);
  const [Picker, setPicker] = useState<PickerComponent | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (open) setHasOpened(true);
    else setLoadFailed(false);
  }, [open]);

  useEffect(() => {
    if (!open || Picker) return;
    let cancelled = false;
    setLoadFailed(false);
    loadMapLocationPicker()
      .then((component) => {
        if (!cancelled) setPicker(() => component);
      })
      .catch((error) => {
        if (cancelled) return;
        reloadIfStaleChunk(error);
        setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, Picker, attempt]);

  if (!hasOpened) return null;
  if (Picker) return <Picker {...props} />;
  if (!open) return null;

  return (
    <PickerLoadingOverlay
      failed={loadFailed}
      onRetry={() => setAttempt((n) => n + 1)}
      onClose={() => props.onOpenChange(false)}
    />
  );
};

export default MapLocationPickerLazy;
