import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer, useMapEvents, useMap, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { Loader2, MapPin, Navigation, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { reverseGeocodeToMapLocation, searchPlaces, type PlaceSearchResult } from "@/lib/reverseGeocode";
import { cn } from "@/lib/utils";
import type { MapLocationAddress } from "@/types/mapLocation";

delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: string })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

function MapClickHandler({
  onPick,
}: {
  onPick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

/** Imperatively flies the map when a search result is chosen. */
function MapFlyController({
  flyTarget,
  onFlyDone,
}: {
  flyTarget: { lat: number; lng: number; nonce: number } | null;
  onFlyDone: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!flyTarget) return;
    try {
      map.flyTo([flyTarget.lat, flyTarget.lng], 15, { duration: 0.8 });
    } catch {
      // map not ready / torn down — never let a view animation crash the sheet
    }
    onFlyDone();
  }, [flyTarget, map, onFlyDone]);
  return null;
}

/** Fits the map to show both From and To pins. */
function MapBoundsController({
  bounds,
  onDone,
}: {
  bounds: [[number, number], [number, number]] | null;
  onDone: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!bounds) return;
    try {
      const b = L.latLngBounds(bounds);
      map.fitBounds(b, { padding: [40, 40], maxZoom: 14 });
    } catch {
      // map not ready / torn down
    }
    onDone();
  }, [bounds, map, onDone]);
  return null;
}

/** Smoothly centers an existing map on a new position WITHOUT remounting it.
 *  Used for geolocation fixes so the map glides to the pin instead of
 *  being destroyed/recreated (which snapped the zoom and lost pan state). */
function MapCenterController({
  centerTarget,
  onDone,
}: {
  centerTarget: { lat: number; lng: number; nonce: number } | null;
  onDone: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!centerTarget) return;
    try {
      map.flyTo([centerTarget.lat, centerTarget.lng], 15, { duration: 0.9 });
    } catch {
      // map not ready / torn down
    }
    onDone();
  }, [centerTarget, map, onDone]);
  return null;
}

export type MapLocationPickerProps = {
  /** Called with WGS84 coordinates and structured address after confirm. */
  onSelect: (lat: number, lng: number, address: MapLocationAddress) => void;
  defaultLocation?: { lat: number; lng: number };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  /** When true, automatically requests the device location as soon as the picker opens. */
  autoLocate?: boolean;
  /** Travel mode: renames buttons and shows a place search above "Use my location". */
  travelMode?: boolean;
  onSelectFrom?: (lat: number, lng: number, address: MapLocationAddress) => void;
  onSelectTo?: (lat: number, lng: number, address: MapLocationAddress) => void;
  /** Already-chosen place text shown in the single search box when the picker opens again. */
  initialPlaceLabel?: string | null;
  /** Travel mode: already-chosen From place (label + optional pin position) shown on reopen. */
  initialFrom?: { label: string; position?: [number, number] | null } | null;
  /** Travel mode: already-chosen To place (label + optional pin position) shown on reopen. */
  initialTo?: { label: string; position?: [number, number] | null } | null;
};

const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 };

/** Guard against NaN / out-of-range fixes so a bad value can never be saved. */
const isValidCoords = (lat: number, lng: number): boolean =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

function geolocationErrorMessage(code: number, fallback: string): string {
  switch (code) {
    case 1:
      return "Location permission is blocked. Allow it for this site in your browser settings — and turn on your phone's Location Services — then try again, or pick a point on the map.";
    case 2:
      return "Position unavailable. Check GPS / network, or pick on the map.";
    case 3:
      return "Location request timed out. Try again or pick on the map.";
    default:
      return fallback || "Could not get your location.";
  }
}

/** Search box for a place name. Long loaded location text can be scrolled
 *  left/right by swiping inside the box on a touch screen, with the mouse
 *  wheel, or with the caret keys while typing. No scrollbar is shown. */
function PlaceSearchInput({
  value,
  onChange,
  onFocus,
  onActivate,
  active = false,
  onClear,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  /** Called when the box gains focus — marks it as the box a map tap fills. */
  onActivate?: () => void;
  /** Selected state: shown as a thicker border. */
  active?: boolean;
  onClear: () => void;
  placeholder: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Touch swipe inside the box scrolls the loaded place text left/right.
  // A vertical swipe is left alone so the sheet still scrolls normally.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let startScroll = 0;
    let axis: "none" | "x" | "y" = "none";
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startScroll = el.scrollLeft;
      axis = "none";
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      // Nothing to scroll: let the sheet take the swipe.
      if (el.scrollWidth <= el.clientWidth + 1) { axis = "y"; return; }
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (axis === "none") {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (axis !== "x") return;
      // Stop page scroll, caret moves and text selection during the swipe.
      e.preventDefault();
      el.scrollLeft = startScroll - dx;
    };
    const onTouchEnd = () => { axis = "none"; };
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  // Mouse wheel / trackpad scrolls the loaded place text left-right.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      el.scrollLeft += delta;
      e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div className="relative">
      {!value && <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-black pointer-events-none" strokeWidth={2.5} />}
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => { onActivate?.(); onFocus?.(); }}
        placeholder={placeholder}
        autoComplete="off"
        style={{ paddingLeft: value ? '1rem' : '5rem' }}
        data-active={active || undefined}
        className={`rounded-[12px] h-12 sm:h-14 min-h-[48px] w-full ${value ? 'pl-4' : 'pl-20'} pr-14 text-base font-medium bg-white ${active ? 'border-[3px]' : 'border-[1.5px]'} border-black focus:outline-none focus-visible:outline-none focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 transition-all duration-200 placeholder:text-black placeholder:opacity-100 placeholder:font-black placeholder:text-[11px] text-slate-900`}
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-[1px] top-0 bottom-0 flex w-6 items-center justify-center rounded-r-lg border-y-[1.5px] border-r-[1.5px] border-l-0 border-black bg-black hover:bg-gray-800"
          aria-label="Clear place search"
        >
          <X className="h-4 w-4 text-white" />
        </button>
      )}
    </div>
  );
}

export function MapLocationPicker({
  onSelect,
  defaultLocation,
  open,
  onOpenChange,
  title = "Choose location",
  autoLocate = false,
  travelMode = false,
  onSelectFrom,
  onSelectTo,
  initialPlaceLabel = null,
  initialFrom = null,
  initialTo = null,
}: MapLocationPickerProps) {
  const isMobile = useIsMobile();
  // Touch screens get bigger pins and a taller map so a finger can pick points easily.
  const isTouchDevice =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
  const touchMarkerIcon = useMemo(
    () =>
      isTouchDevice
        ? L.icon({
            iconUrl: markerIcon,
            iconRetinaUrl: markerIcon2x,
            shadowUrl: markerShadow,
            iconSize: [34, 56],
            iconAnchor: [17, 56],
            shadowSize: [54, 54],
          })
        : undefined,
    [isTouchDevice]
  );
  // Only pass `icon` when a custom icon exists. Passing `icon={undefined}`
  // overwrites Leaflet's default icon with undefined and crashes the map
  // when a marker is added.
  const touchIconProps = useMemo(() => (touchMarkerIcon ? { icon: touchMarkerIcon } : {}), [touchMarkerIcon]);
  const worldCenter = travelMode ? { lat: 0, lng: 0 } : DEFAULT_CENTER;
  const [position, setPosition] = useState<[number, number]>([
    defaultLocation?.lat ?? worldCenter.lat,
    defaultLocation?.lng ?? worldCenter.lng,
  ]);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [mapInstanceKey, setMapInstanceKey] = useState(0);

  // Place search inside the picker
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [placeSearching, setPlaceSearching] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [pickedLabel, setPickedLabel] = useState<string | null>(null);
  const pickedLabelRef = useRef<string | null>(null);

  // Independent search state for Travel mode's From/To search bars.
  const [fromQuery, setFromQuery] = useState('');
  const [fromResults, setFromResults] = useState<PlaceSearchResult[]>([]);
  const [fromSearching, setFromSearching] = useState(false);
  const [fromError, setFromError] = useState<string | null>(null);
  const [fromOpen, setFromOpen] = useState(false);
  const [fromPosition, setFromPosition] = useState<[number, number] | null>(null);
  const fromPickedLabelRef = useRef<string | null>(null);
  const [toQuery, setToQuery] = useState('');
  const [toResults, setToResults] = useState<PlaceSearchResult[]>([]);
  const [toSearching, setToSearching] = useState(false);
  const [toError, setToError] = useState<string | null>(null);
  const [toOpen, setToOpen] = useState(false);
  const [toPosition, setToPosition] = useState<[number, number] | null>(null);
  const toPickedLabelRef = useRef<string | null>(null);
  const [boundsTarget, setBoundsTarget] = useState<[[number, number], [number, number]] | null>(null);
  // Travel mode: which search box (From or To) is selected. A tap on the map
  // then writes that place into the selected box.
  const [activeTravelField, setActiveTravelField] = useState<'from' | 'to' | null>(null);
  const mapTapSeqRef = useRef(0);

  // When both From and To pins exist, fit the map to show both.
  useEffect(() => {
    if (travelMode && fromPosition && toPosition) {
      setBoundsTarget([fromPosition, toPosition]);
    }
  }, [travelMode, fromPosition, toPosition]);
  // Cleans up an in-flight "Use my location" attempt (timers + GPS watcher)
  // and marks it finished so queued callbacks become no-ops.
  const geoCleanupRef = useRef<(() => void) | null>(null);
  const cancelGeoAttempt = useCallback(() => {
    geoCleanupRef.current?.();
    geoCleanupRef.current = null;
    setGeoLoading(false);
  }, []);
  // Lets the precision-upgrade watcher skip auto-confirm when the user has
  // already closed the picker (manually confirmed or cancelled).
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number; nonce: number } | null>(null);
  // Geolocation fixes glide the existing map here instead of remounting it.
  const [centerTarget, setCenterTarget] = useState<{ lat: number; lng: number; nonce: number } | null>(null);
  const searchSeqRef = useRef(0);
  // Latest already-chosen places, read when the picker opens (refs keep the
  // open effect from re-running on every parent render while the sheet is up).
  const initialRef = useRef({ placeLabel: initialPlaceLabel ?? '', from: initialFrom, to: initialTo });
  initialRef.current = { placeLabel: initialPlaceLabel ?? '', from: initialFrom, to: initialTo };

  // Reset place search whenever the picker opens/closes
  useEffect(() => {
    if (!open) {
      setPlaceQuery("");
      setPlaceResults([]);
      setPlaceSearching(false);
      setPlaceError(null);
      setPlaceOpen(false);
      setPickedLabel(null);
      pickedLabelRef.current = null;
      fromPickedLabelRef.current = null;
      toPickedLabelRef.current = null;
      setFromQuery(''); setFromResults([]); setFromOpen(false); setFromError(null); setFromSearching(false); setFromPosition(null);
      setToQuery(''); setToResults([]); setToOpen(false); setToError(null); setToSearching(false); setToPosition(null);
      setBoundsTarget(null);
      setFlyTarget(null);
      setActiveTravelField(null);
    }
  }, [open]);

  // Debounced forward-geocode as the user types (600ms, respects Nominatim rate limits)
  useEffect(() => {
    const q = placeQuery.trim();
    // Skip the search triggered by programmatically filling the input with the picked label
    if (pickedLabelRef.current && q === pickedLabelRef.current.trim()) return;
    if (!open || q.length < 3) {
      setPlaceResults([]);
      setPlaceOpen(false);
      setPlaceError(null);
      setPlaceSearching(false);
      return;
    }
    const seq = ++searchSeqRef.current;
    setPlaceSearching(true);
    setPlaceError(null);
    const t = setTimeout(async () => {
      try {
        const results = await searchPlaces(q);
        if (seq !== searchSeqRef.current) return; // stale response
        setPlaceResults(results);
        setPlaceOpen(true);
        if (results.length === 0) setPlaceError(null);
      } catch {
        if (seq !== searchSeqRef.current) return;
        setPlaceResults([]);
        setPlaceError("Search failed — try again or pick on the map.");
      } finally {
        if (seq === searchSeqRef.current) setPlaceSearching(false);
      }
    }, 600);
    return () => clearTimeout(t);
  }, [placeQuery, open]);

  // Debounced search for Travel 'From' bar.
  useEffect(() => {
    const q = fromQuery.trim();
    if (fromPickedLabelRef.current && q === fromPickedLabelRef.current.trim()) {
      setFromResults([]); setFromOpen(false); setFromError(null); setFromSearching(false); return;
    }
    if (!open || !travelMode || q.length < 3) {
      setFromResults([]); setFromOpen(false); setFromError(null); setFromSearching(false); return;
    }
    setFromSearching(true); setFromError(null);
    const t = setTimeout(async () => {
      try {
        const results = await searchPlaces(q);
        setFromResults(results); setFromOpen(true);
        if (results.length === 0) setFromError(null);
      } catch {
        setFromResults([]); setFromError('Search failed — try again or pick on the map.');
      } finally { setFromSearching(false); }
    }, 600);
    return () => clearTimeout(t);
  }, [fromQuery, open, travelMode]);

  // Debounced search for Travel 'To' bar.
  useEffect(() => {
    const q = toQuery.trim();
    if (toPickedLabelRef.current && q === toPickedLabelRef.current.trim()) {
      setToResults([]); setToOpen(false); setToError(null); setToSearching(false); return;
    }
    if (!open || !travelMode || q.length < 3) {
      setToResults([]); setToOpen(false); setToError(null); setToSearching(false); return;
    }
    setToSearching(true); setToError(null);
    const t = setTimeout(async () => {
      try {
        const results = await searchPlaces(q);
        setToResults(results); setToOpen(true);
        if (results.length === 0) setToError(null);
      } catch {
        setToResults([]); setToError('Search failed — try again or pick on the map.');
      } finally { setToSearching(false); }
    }, 600);
    return () => clearTimeout(t);
  }, [toQuery, open, travelMode]);

  const handlePickPlace = useCallback((r: PlaceSearchResult) => {
    cancelGeoAttempt(); // the user chose a place - stop the GPS attempt
    setPosition([r.lat, r.lng]);
    setError(null);
    setPlaceOpen(false);
    setPlaceSearching(false);
    setPlaceError(null);
    setPlaceResults([]);
    // Keep the chosen place visible inside the search input
    pickedLabelRef.current = r.label;      setPickedLabel(r.label);
    setPlaceQuery(r.label);
    setFlyTarget({ lat: r.lat, lng: r.lng, nonce: Date.now() });
  }, []);

  const handlePickFrom = useCallback(async (r: PlaceSearchResult) => {
    setFromPosition([r.lat, r.lng]);
    fromPickedLabelRef.current = r.label;
    setFromOpen(false); setFromSearching(false); setFromError(null); setFromResults([]);
    setFromQuery(r.label);
    setFlyTarget({ lat: r.lat, lng: r.lng, nonce: Date.now() });
    try {
      const address = await reverseGeocodeToMapLocation(r.lat, r.lng);
      onSelectFrom?.(r.lat, r.lng, address);
    } catch {
      // Reverse geocoding failed; keep the chosen place by reporting its label.
      onSelectFrom?.(r.lat, r.lng, {
        latitude: r.lat,
        longitude: r.lng,
        city: null,
        state: null,
        country: null,
        formatted_address: r.label,
      });
    }
  }, [onSelectFrom]);

  const handleUseMyLocationTravel = useCallback(() => {
    // Cancel any previous attempt (normal or travel) still in flight.
    geoCleanupRef.current?.();
    geoCleanupRef.current = null;
    setGeoError(null);

    if (!navigator.geolocation) {
      setGeoError('Your browser does not support GPS location. Pick a point on the map instead.');
      return;
    }
    if (window.isSecureContext === false) {
      setGeoError('Location is blocked because this page is not on a secure connection. Open the app via https:// (or localhost during development), or pick a point on the map.');
      return;
    }

    setGeoLoading(true);

    const PRECISE_ACCURACY = 100;
    let finished = false;
    let best: { lat: number; lng: number; accuracy: number } | null = null;
    let watchId: number | null = null;
    let firstTimer: ReturnType<typeof setTimeout> | undefined;
    let deadlineTimer: ReturnType<typeof setTimeout> | undefined;
    let permissionState: PermissionState | "unknown" = "unknown";
    let permissionStatus: PermissionStatus | null = null;
    const onPermissionChange = () => {
      if (permissionStatus) permissionState = permissionStatus.state;
    };
    if (navigator.permissions?.query) {
      try {
        navigator.permissions
          .query({ name: "geolocation" as PermissionName })
          .then((status) => {
            if (finished) return;
            permissionStatus = status;
            permissionState = status.state;
            try {
              status.addEventListener("change", onPermissionChange);
            } catch {}
          })
          .catch(() => {});
      } catch {
        // permissions.query can throw synchronously in old WebViews
      }
    }

    const stopWatch = () => {
      if (watchId !== null) {
        try { navigator.geolocation.clearWatch(watchId); } catch {}
        watchId = null;
      }
    };
    const cleanup = () => {
      finished = true;
      clearTimeout(firstTimer);
      clearTimeout(deadlineTimer);
      stopWatch();
      if (permissionStatus) {
        try { permissionStatus.removeEventListener("change", onPermissionChange); } catch {}
      }
      if (geoCleanupRef.current === cleanup) geoCleanupRef.current = null;
    };
    geoCleanupRef.current = cleanup;

    const fail = (code: number, fallback: string) => {
      if (finished) return;
      cleanup();
      setGeoLoading(false);
      setGeoError(geolocationErrorMessage(code, fallback));
    };

    const applyFix = async (lat: number, lng: number) => {
      if (finished || !openRef.current) { cleanup(); return; }
      cleanup();
      setFromPosition([lat, lng]);
      setFlyTarget({ lat, lng, nonce: Date.now() });
      const fallbackText = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      // Show a label immediately so the pin is visible even if reverse geocoding is slow or fails.
      fromPickedLabelRef.current = fallbackText;
      setFromQuery(fallbackText);
      setGeoLoading(false);
      setGeoError(null);
      try {
        const address = await reverseGeocodeToMapLocation(lat, lng);
        if (!openRef.current) return;
        onSelectFrom?.(lat, lng, address);
        const text = address.formatted_address || address.city || fallbackText;
        fromPickedLabelRef.current = text;
        setFromQuery(text);
      } catch {
        if (!openRef.current) return;
        // Reverse geocoding failed; keep the coordinate label and emit a minimal address.
        const address: MapLocationAddress = {
          latitude: lat,
          longitude: lng,
          city: null,
          state: null,
          country: null,
          formatted_address: fallbackText,
        };
        onSelectFrom?.(lat, lng, address);
      }
    };

    const record = (lat: number, lng: number, acc: number) => {
      if (finished || !isValidCoords(lat, lng)) return;
      const accuracy = Number.isFinite(acc) ? acc : Number.MAX_SAFE_INTEGER;
      if (!best || accuracy < best.accuracy) best = { lat, lng, accuracy };
      // Only a precise real fix is used. A loose answer is kept but never
      // written into From — it can be hundreds of metres off.
      if (accuracy <= PRECISE_ACCURACY) void applyFix(lat, lng);
    };

    const startWatch = () => {
      if (finished || watchId !== null) return;
      try {
        watchId = navigator.geolocation.watchPosition(
          (pos) => record(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
          () => {},
          { enableHighAccuracy: true, timeout: 30_000, maximumAge: 0 }
        );
      } catch {
        // watch unavailable — the deadline below still closes the attempt cleanly
      }
    };

    const startFallback = () => {
      if (finished) return;
      clearTimeout(firstTimer);
      if (permissionState === "denied" && !best) { fail(1, ""); return; }
      startWatch();
      if (deadlineTimer !== undefined) return;
      deadlineTimer = setTimeout(() => {
        if (finished) return;
        if (permissionState === "denied" && !best) { fail(1, ""); return; }
        if (best) {
          fail(3, "Couldn't get a precise location. Turn on location services and try again, or search for the place.");
        } else {
          fail(3, "Location request timed out. Try again or pick a point on the map.");
        }
      }, 16_000);
    };

    // One request first so the permission prompt shows once.
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          record(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
          startFallback();
        },
        (err) => {
          if (err.code === 1) { fail(1, ""); return; }
          if (permissionState === "denied") { fail(1, ""); return; }
          startFallback();
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
      );
    } catch {
      fail(2, "Position unavailable. Check GPS / network, or pick on the map.");
      return;
    }
    firstTimer = setTimeout(startFallback, 4_000);
  }, [onSelectFrom]);

  const handlePickTo = useCallback(async (r: PlaceSearchResult) => {
    setToPosition([r.lat, r.lng]);
    toPickedLabelRef.current = r.label;
    setToOpen(false); setToSearching(false); setToError(null); setToResults([]);
    setToQuery(r.label);
    setFlyTarget({ lat: r.lat, lng: r.lng, nonce: Date.now() });
    try {
      const address = await reverseGeocodeToMapLocation(r.lat, r.lng);
      onSelectTo?.(r.lat, r.lng, address);
    } catch {
      // Reverse geocoding failed; keep the chosen place by reporting its label.
      onSelectTo?.(r.lat, r.lng, {
        latitude: r.lat,
        longitude: r.lng,
        city: null,
        state: null,
        country: null,
        formatted_address: r.label,
      });
    }
  }, [onSelectTo]);

  useEffect(() => {
    if (!open) {
      geoCleanupRef.current?.();
      geoCleanupRef.current = null;
      setError(null);
      setConfirming(false);
      setGeoError(null);
      setGeoLoading(false);
      return;
    }
    setPosition([
      defaultLocation?.lat ?? (travelMode ? 0 : DEFAULT_CENTER.lat),
      defaultLocation?.lng ?? (travelMode ? 0 : DEFAULT_CENTER.lng),
    ]);
    setMapInstanceKey(0);
    // Reopening shows the places already chosen: the From/To inputs and pins
    // (or the single search box) are filled again instead of blank.
    const init = initialRef.current;
    if (travelMode) {
      const fLabel = init.from?.label?.trim() ?? '';
      const tLabel = init.to?.label?.trim() ?? '';
      setFromQuery(fLabel);
      fromPickedLabelRef.current = fLabel || null;
      setFromPosition(init.from?.position ?? null);
      setFromResults([]); setFromOpen(false); setFromError(null); setFromSearching(false);
      setToQuery(tLabel);
      toPickedLabelRef.current = tLabel || null;
      setToPosition(init.to?.position ?? null);
      setToResults([]); setToOpen(false); setToError(null); setToSearching(false);
      // One saved pin needs the map taken to it; with both pins the bounds
      // effect frames the whole route.
      const onlyPos = init.from?.position && !init.to?.position
        ? init.from.position
        : init.to?.position && !init.from?.position
          ? init.to.position
          : null;
      if (onlyPos) setFlyTarget({ lat: onlyPos[0], lng: onlyPos[1], nonce: Date.now() });
    } else {
      const label = init.placeLabel.trim();
      setPlaceQuery(label);
      pickedLabelRef.current = label || null;
      setPickedLabel(label || null);
      setPlaceResults([]); setPlaceOpen(false); setPlaceError(null); setPlaceSearching(false);
    }
  }, [open, defaultLocation?.lat, defaultLocation?.lng]);

  const mapKey = useMemo(
    () =>
      `${open ? "1" : "0"}`,
    [open]
  );

  // Travel mode: write a tapped map point into the selected From/To box.
  // The coordinates show at once, then the place name replaces them when the
  // lookup finishes (or stays as coordinates if the lookup fails).
  const fillTravelFieldFromMap = useCallback(async (lat: number, lng: number, field: 'from' | 'to') => {
    const seq = ++mapTapSeqRef.current;
    const coordsText = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    const pos: [number, number] = [lat, lng];
    if (field === 'from') {
      setFromPosition(pos);
      fromPickedLabelRef.current = coordsText;
      setFromQuery(coordsText);
      setFromResults([]); setFromOpen(false); setFromError(null); setFromSearching(false);
    } else {
      setToPosition(pos);
      toPickedLabelRef.current = coordsText;
      setToQuery(coordsText);
      setToResults([]); setToOpen(false); setToError(null); setToSearching(false);
    }
    try {
      const address = await reverseGeocodeToMapLocation(lat, lng);
      if (seq !== mapTapSeqRef.current) return; // a newer tap took over
      const text = address.formatted_address || address.city || coordsText;
      if (field === 'from') {
        fromPickedLabelRef.current = text;
        setFromQuery(text);
        onSelectFrom?.(lat, lng, address);
      } else {
        toPickedLabelRef.current = text;
        setToQuery(text);
        onSelectTo?.(lat, lng, address);
      }
    } catch {
      if (seq !== mapTapSeqRef.current) return;
      const address: MapLocationAddress = {
        latitude: lat,
        longitude: lng,
        city: null,
        state: null,
        country: null,
        formatted_address: coordsText,
      };
      if (field === 'from') onSelectFrom?.(lat, lng, address);
      else onSelectTo?.(lat, lng, address);
    }
  }, [onSelectFrom, onSelectTo]);

  const onMapClick = useCallback((lat: number, lng: number) => {
    cancelGeoAttempt(); // the user picked a point - stop the GPS attempt
    setPosition([lat, lng]);
    setError(null);
    if (travelMode && activeTravelField) {
      void fillTravelFieldFromMap(lat, lng, activeTravelField);
    }
  }, [cancelGeoAttempt, travelMode, activeTravelField, fillTravelFieldFromMap]);

  const onMarkerDragEnd = useCallback((e: L.LeafletEvent) => {
    cancelGeoAttempt(); // the user moved the pin - stop the GPS attempt
    const m = e.target as L.Marker;
    const ll = m.getLatLng();
    setPosition([ll.lat, ll.lng]);
    setError(null);
  }, []);

  // Shared confirm: reverse-geocode the given coords, emit selection, close.
  const doConfirm = useCallback(async (coords: [number, number]) => {
    const [lat, lng] = coords;
    setConfirming(true);
    setError(null);
    try {
      const address = await reverseGeocodeToMapLocation(lat, lng);
      onSelect(lat, lng, address);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not resolve address. Try again.");
    } finally {
      setConfirming(false);
    }
  }, [onSelect, onOpenChange]);

  // Keep the latest doConfirm in a ref so the geolocation callbacks below always
  // invoke the current version (with fresh onSelect / pendingDistanceSort),
  // never a stale closure from an earlier render.
  const doConfirmRef = useRef(doConfirm);
  useEffect(() => {
    doConfirmRef.current = doConfirm;
  }, [doConfirm]);

  const handleUseMyLocation = useCallback(() => {
    // Cancel any attempt still in flight from a previous click.
    geoCleanupRef.current?.();
    geoCleanupRef.current = null;
    setGeoError(null);
    setError(null);

    // Hard blocks we can detect BEFORE asking: no geolocation support at all,
    // or an insecure context (geolocation requires https:// or localhost and
    // is silently denied — no permission prompt — over plain http).
    if (!navigator.geolocation) {
      setGeoError("Your browser does not support GPS location. Pick a point on the map instead.");
      return;
    }
    if (window.isSecureContext === false) {
      setGeoError("Location is blocked because this page is not on a secure connection. Open the app via https:// (or localhost during development), or pick a point on the map.");
      return;
    }

    setGeoLoading(true);

    // Note (do not shortcut on this): some browsers report "denied" for a site
    // that has never been asked, and several in-app browsers and WebViews get
    // it wrong outright. So the request itself is always attempted first. The
    // live permission state is then used to tell a real block apart from a
    // plain timeout. Only real device/network fixes are ever used.
    let permissionState: PermissionState | "unknown" = "unknown";
    let permissionStatus: PermissionStatus | null = null;
    const onPermissionChange = () => {
      if (permissionStatus) permissionState = permissionStatus.state;
    };
    if (navigator.permissions?.query) {
      try {
        navigator.permissions
          .query({ name: "geolocation" as PermissionName })
          .then((status) => {
            if (finished) return;
            permissionStatus = status;
            permissionState = status.state;
            try {
              status.addEventListener("change", onPermissionChange);
            } catch {
              // Older browsers: status has no change event — one-time state is enough.
            }
          })
          .catch(() => {}); // Safari may not support this query — ignore
      } catch {
        // permissions.query can throw synchronously in old WebViews
      }
    }

    // ---- Attempt state -----------------------------------------------------
    // `finished` means this attempt is over: a street-level fix was confirmed,
    // permission was denied, nothing was found, or the user took over (map tap
    // / drag / search cancels us). Coarse results NEVER set it - they only
    // place a provisional pin, so a later precise fix can still take over and
    // auto-confirm. This is the core fix: the old code committed the FIRST
    // answer (often a village-level network/IP guess) as "your location".
    let finished = false;
    let gpsErrorCode = 0;
    let watchId: number | null = null;
    let best: { lat: number; lng: number; accuracy: number } | null = null;
    let approximatePlaced = false;

    // Only fixes at or below this accuracy (metres) are auto-confirmed. 100 m
    // covers normal phone GPS and laptop Wi-Fi fixes; anything looser is held
    // as an approximate (still real, never IP) pin so it can still sharpen.
    const PRECISION_MAX_ACCURACY = 100;

    // Declared up-front so cleanup can always clear them.
    let tEarly: ReturnType<typeof setTimeout> | undefined;
    let tFail: ReturnType<typeof setTimeout> | undefined;
    let t2: ReturnType<typeof setTimeout> | undefined;
    let tWatchEnd: ReturnType<typeof setTimeout> | undefined;
    let tFirst: ReturnType<typeof setTimeout> | undefined;

    const stopWatch = () => {
      if (watchId !== null && navigator.geolocation) {
        try { navigator.geolocation.clearWatch(watchId); } catch {}
        watchId = null;
      }
    };

    const clearTimers = () => {
      clearTimeout(tEarly);
      clearTimeout(tFail);
      clearTimeout(t2);
      clearTimeout(tWatchEnd);
      clearTimeout(tFirst);
    };

    // Ends the attempt for good - queued GPS callbacks after this are no-ops.
    const cleanup = () => {
      finished = true;
      clearTimers();
      stopWatch();
      if (permissionStatus) {
        try {
          permissionStatus.removeEventListener("change", onPermissionChange);
        } catch {}
      }
      if (geoCleanupRef.current === cleanup) geoCleanupRef.current = null;
    };

    // Final commit - reached ONLY by street-level (precise) fixes.
    const commit = (lat: number, lng: number) => {
      if (finished || !isValidCoords(lat, lng)) return;
      if (!openRef.current) { cleanup(); return; } // user already closed us
      finished = true;
      cleanup();
      setPosition([lat, lng]);
      setCenterTarget({ lat, lng, nonce: Date.now() });
      setGeoLoading(false);
      setGeoError(null);
      void doConfirmRef.current([lat, lng]);
    };

    // Background listener for a precise fix. Started immediately on click (not
    // only after a fallback) so the pin upgrades the moment GPS locks, and
    // auto-confirms once the fix is street-level.
    const startPrecisionWatch = () => {
      if (watchId !== null || finished || !navigator.geolocation) return;
      try {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const c = pos.coords;
            if (finished || !isValidCoords(c.latitude, c.longitude)) return;
            const acc = Number.isFinite(c.accuracy) ? c.accuracy : Number.MAX_SAFE_INTEGER;
            if (acc <= PRECISION_MAX_ACCURACY) {
              commit(c.latitude, c.longitude);
              return;
            }
            // Coarse real fix: kept as provisional, and any approximate pin
            // already on screen glides to a tighter fix (see recordCoarse).
            recordCoarse(c.latitude, c.longitude, acc);
          },
          () => {},
          { enableHighAccuracy: true, timeout: 30_000, maximumAge: 0 }
        );
      } catch {
        // watch unavailable — timers still finish the attempt
      }
      if (tWatchEnd === undefined) {
        tWatchEnd = setTimeout(() => {
          stopWatch();
          if (!finished && approximatePlaced) {
            setGeoError('Approximate location - drag the pin to fine-tune it, then tap "Use this location".');
          }
        }, 30_000);
      }
    };

    // Coarse results are only HELD as provisional, never confirmed on arrival:
    // a network fix can claim 30 m yet be streets off, so a watch keeps
    // listening for a tighter fix.
    const recordCoarse = (lat: number, lng: number, accuracy: number) => {
      if (finished || !isValidCoords(lat, lng)) return;
      const previous = best;
      if (!best || accuracy < best.accuracy) {
        best = { lat, lng, accuracy };
      }
      // Only a better real fix may move an approximate pin already on screen.
      if (best !== previous && approximatePlaced && best) {
        setPosition([best.lat, best.lng]);
        setCenterTarget({ lat: best.lat, lng: best.lng, nonce: Date.now() });
      }
    };

    // Last resort: an approximate pin - kept OPEN and upgradeable, never
    // silently committed as "your location".
    const placeApproximate = () => {
      if (finished || approximatePlaced || !best) return;
      // A blocked site must show the permission message, not a pin.
      if (permissionState === "denied") { showPermissionDenied(); return; }
      approximatePlaced = true;
      clearTimeout(tEarly);
      clearTimeout(tFail);
      setPosition([best.lat, best.lng]);
      setCenterTarget({ lat: best.lat, lng: best.lng, nonce: Date.now() });
      setGeoLoading(false);
      setGeoError(
        'Approximate location placed - still searching for a precise GPS fix. The pin will snap to your exact spot automatically. You can also drag it, then tap "Use this location".'
      );
      startPrecisionWatch();
    };

    const showPermissionDenied = () => {
      if (finished) return;
      cleanup();
      setGeoLoading(false);
      setGeoError(geolocationErrorMessage(1, ""));
    };
    geoCleanupRef.current = cleanup;

    let startedSources = false;

    // A precise real fix is committed right away. A looser real fix is kept as
    // the provisional pin (never an IP guess) and the watcher keeps trying to
    // sharpen it, so the saved location stays precise in both forms.
    const onFix = (pos: GeolocationPosition) => {
      if (finished) return;
      const c = pos.coords;
      if (!isValidCoords(c.latitude, c.longitude)) return;
      const acc = Number.isFinite(c.accuracy) ? c.accuracy : Number.MAX_SAFE_INTEGER;
      if (acc <= PRECISION_MAX_ACCURACY) {
        commit(c.latitude, c.longitude);
        return;
      }
      recordCoarse(c.latitude, c.longitude, acc);
    };

    // Every other source (precise watcher, coarse network fix) and the
    // fallback timers start only once the FIRST request has settled, so no
    // second request competes with the permission dialog.
    const startBackgroundSources = () => {
      if (finished || startedSources) return;
      startedSources = true;
      clearTimeout(tFirst);

      // No fix yet and the site is known blocked: report that instead of
      // letting watch/network attempts run on a permission that will never
      // be granted (this is the common desktop/WebView timeout case).
      if (permissionState === "denied" && !best) {
        showPermissionDenied();
        return;
      }

      // Fallback schedule:
      //   8s - drop an approximate pin if we only have a coarse answer so far
      //        (still upgradeable, NOT confirmed)
      //  16s - absolute deadline (geolocation can hang entirely on some
      //        machines): approximate pin if we have one, real error otherwise
      tEarly = setTimeout(placeApproximate, 8_000);
      t2 = setTimeout(() => {
        if (finished) return;
        if (permissionState === "denied") { showPermissionDenied(); return; }
        if (best) { placeApproximate(); return; }
        finished = true;
        cleanup();
        setGeoLoading(false);
        setGeoError(
          gpsErrorCode
            ? geolocationErrorMessage(gpsErrorCode, "Could not determine your location. Check your connection, or pick a point on the map.")
            : "Could not determine your location. Check your connection, or pick a point on the map."
        );
      }, 16_000);

      startPrecisionWatch();

      // Source 2: network location - fast, coarse; held as a provisional result.
      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const c = pos.coords;
            if (isValidCoords(c.latitude, c.longitude)) {
              recordCoarse(c.latitude, c.longitude, Number.isFinite(c.accuracy) ? c.accuracy : 800);
            }
          },
          () => {},
          { enableHighAccuracy: false, timeout: 8_000, maximumAge: 60_000 }
        );
      } catch {
        // network geolocation unavailable — IP/watch already running
      }

    };

    // Source 1: ONE GPS request first — a single request is what makes the
    // phone show its permission dialog. Sending several geolocation requests at
    // the same moment makes some phones (iOS Safari especially) answer all but
    // the first with PERMISSION_DENIED while the dialog is still open, so a new
    // user never saw a prompt and landed straight on "enable location in
    // settings".
    const requestFix = (onDenied: () => void) => {
      try {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            onFix(pos);
            startBackgroundSources();
          },
          (err) => {
            gpsErrorCode = err.code;
            if (err.code === 1) {
              onDenied();
              return;
            }
            // Some desktop browsers and WebViews report a blocked or disabled
            // location service as timeout/unavailable instead of PERMISSION_DENIED.
            // Respect a known-denied permission here: never drift into an IP
            // guess when the site is not allowed to use location.
            if (permissionState === "denied") {
              showPermissionDenied();
              return;
            }
            // GPS unavailable/timeout: if a real coarse fix lands, show it quickly.
            tFail = setTimeout(() => { if (!finished && best) placeApproximate(); }, 3_000);
            startBackgroundSources();
          },
          { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 }
        );
      } catch {
        // A synchronous throw from geolocation (locked-down WebView, bad
        // options) must end as a message, never as a crash.
        if (permissionState === "denied") {
          showPermissionDenied();
          return;
        }
        gpsErrorCode = 2;
        startBackgroundSources();
      }
    };

    requestFix(() => {
      // Already remembered as blocked: no dialog will appear, so explain it.
      if (permissionState === "denied") {
        showPermissionDenied();
        return;
      }
      // Otherwise the denial can land before the dialog was actually answered
      // (iOS answers extra requests that way). Give the device one more try.
      tFail = setTimeout(() => {
        if (finished) return;
        requestFix(showPermissionDenied);
      }, 800);
    });

    // If that first request never calls back at all, carry on with the rest.
    tFirst = setTimeout(startBackgroundSources, 4_000);

  }, []);
  const autoLocateFiredRef = useRef(false);
  // Only auto-detect when nothing is chosen yet. With an existing pin, opening
  // would re-run GPS, and a fast street-level fix auto-confirms and closes the
  // picker again - the sheet flashes open and vanishes on every later open.
  const hasExistingLocation = Boolean(defaultLocation);
  useEffect(() => {
    if (open && autoLocate && !autoLocateFiredRef.current && !hasExistingLocation) {
      autoLocateFiredRef.current = true;
      handleUseMyLocation();
    }
    if (!open) {
      autoLocateFiredRef.current = false;
    }
  }, [open, autoLocate, hasExistingLocation, handleUseMyLocation]);

  // The pin's factory position (center of India) is not any user's real
  // location. Until a source actually places it — GPS/network/IP fix, map tap,
  // drag, or place search — confirming would post the same made-up Wardha
  // address for every user on every device, so the confirm button stays locked.
  const pinAtDefault =
    !defaultLocation &&
    Math.abs(position[0] - DEFAULT_CENTER.lat) < 0.005 &&
    Math.abs(position[1] - DEFAULT_CENTER.lng) < 0.005;

  const handleConfirm = async () => {
    if (travelMode) {
      onOpenChange(false);
      return;
    }
    await doConfirm(position);
  };

  const mapBlock = (
    <div className="flex flex-col space-y-2 sm:space-y-3 flex-1 min-h-0 sm:flex-none sm:block">
      {travelMode && (
        <div className="flex items-center gap-2">
          <div className={cn("relative min-w-0 flex-1", (fromSearching || fromError || (fromOpen && fromResults.length > 0)) && "sm:mb-10")}>
            <PlaceSearchInput
              value={fromQuery}
              onChange={setFromQuery}
              onFocus={() => { if (fromResults.length > 0) setFromOpen(true); }}
              onActivate={() => { if (travelMode) setActiveTravelField('from'); }}
              active={travelMode && activeTravelField === 'from'}
              onClear={() => { setFromQuery(''); fromPickedLabelRef.current = null; setFromResults([]); setFromOpen(false); setFromError(null); }}
              placeholder="From"
            />
            {fromSearching && (
              <p className="absolute left-3 top-full mt-1 text-[11px] text-muted-foreground flex items-center gap-1.5 z-20">
                <Loader2 className="h-3 w-3 animate-spin" /> Searching places…
              </p>
            )}
            {fromError && (
              <p className="absolute left-3 top-full mt-1 text-[11px] text-red-600 font-medium z-20">{fromError}</p>
            )}
            {fromOpen && !fromSearching && fromResults.length > 0 && (
              <div className="scrollbar-none absolute z-20 left-0 right-0 top-full mt-1 bg-white border-2 border-black rounded-none shadow-[0_6px_0_0_rgba(0,0,0,0.2)] max-h-44 sm:max-h-56 overflow-y-auto">
                {fromResults.map((r, i) => (
                  <button
                    key={`${r.lat}-${r.lng}-${i}`}
                    type="button"
                    onClick={() => handlePickFrom(r)}
                    className="w-full flex items-start gap-2 px-3 py-2.5 text-left text-xs font-medium text-black hover:bg-blue-50 border-b border-slate-100 last:border-b-0"
                  >
                    <MapPin className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-red-500" />
                    <span className="leading-snug">{r.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-colors hover:bg-red-700 active:scale-95"
          >
            <X className="h-5 w-5" strokeWidth={3} />
          </button>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          className="!w-full !h-14 sm:!h-16 !text-base !font-black !bg-[#16663A] hover:!bg-[#1A7544] !text-white !rounded-2xl !border-0 !shadow-none !transition-all !duration-150 disabled:!opacity-50 !transform !relative !overflow-hidden group touch-manipulation select-none"
          onClick={travelMode ? handleUseMyLocationTravel : handleUseMyLocation}
          disabled={geoLoading || confirming}
        >
          {/* Physical button depth effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent rounded-2xl pointer-events-none" />
          {/* Shimmer effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none rounded-2xl" />
          {geoLoading ? (
            <div className="flex items-center justify-center space-x-2 relative z-10">
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
              <span className="text-white">Getting your location…</span>
            </div>
          ) : (
            <div className="flex items-center justify-center space-x-2 relative z-10">
              <Navigation className="h-5 w-5" />
              <span className="text-white">Use my location</span>
            </div>
          )}
        </Button>
        {geoError ? <p className="text-[11px] sm:text-xs text-red-600 font-medium leading-snug">{geoError}</p> : null}
      </div>
      <p className="text-[10px] sm:text-xs text-muted-foreground leading-relaxed">
        Or tap the map / drag the pin or type your location then confirm.
      </p>      <div
        className={cn(
          "relative w-full overflow-hidden rounded-none bg-slate-100",
          "flex-1 min-h-[210px] sm:min-h-0 sm:flex-none sm:h-[360px]"
        )}
      >
        {open ? (            <MapContainer
              key={mapKey}
              center={position}
              zoom={defaultLocation ? 13 : (travelMode ? 2 : 4)}
            className="h-full w-full z-0"
            style={{ touchAction: 'none' }}
            scrollWheelZoom
            preferCanvas
            tapTolerance={25}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onPick={onMapClick} />
            <MapFlyController flyTarget={flyTarget} onFlyDone={() => setFlyTarget(null)} />
            <MapBoundsController bounds={boundsTarget} onDone={() => setBoundsTarget(null)} />
            <MapCenterController centerTarget={centerTarget} onDone={() => setCenterTarget(null)} />
            {travelMode ? (
              <>
                {fromPosition && <Marker position={fromPosition} {...touchIconProps} />}
                {toPosition && toQuery.trim() && <Marker position={toPosition} {...touchIconProps} />}
                                 {fromPosition && toPosition && toQuery.trim() && (
                   <Polyline positions={[fromPosition, toPosition]} color="#1d4ed8" weight={4} opacity={0.85} dashArray="10 6" lineCap="round" lineJoin="round" />
                )}
              </>
            ) : (
              <Marker position={position} {...touchIconProps} draggable eventHandlers={{ dragend: onMarkerDragEnd }} />
            )}
          </MapContainer>
        ) : null}
      </div>
      {error ? <p className="text-xs text-red-600 font-medium">{error}</p> : null}
      {/* Place search — jump straight to a named location, just above the confirm button.
          Bottom margin only when the results dropdown is open, so there's no gap otherwise. */}
      <div className={cn("relative", ((travelMode ? toSearching : placeSearching) || (travelMode ? toError : placeError) || ((travelMode ? toOpen : placeOpen) && (travelMode ? toResults : placeResults).length > 0)) && "sm:mb-10")}>
        <PlaceSearchInput
          value={travelMode ? toQuery : placeQuery}
          onChange={(v) => (travelMode ? setToQuery(v) : setPlaceQuery(v))}
          onFocus={() => { const isOpen = travelMode ? toOpen : placeOpen; const res = travelMode ? toResults : placeResults; if (res.length > 0) (travelMode ? setToOpen : setPlaceOpen)(true); }}
          onActivate={() => { if (travelMode) setActiveTravelField('to'); }}
          active={travelMode && activeTravelField === 'to'}
          onClear={() => { if (travelMode) { setToQuery(''); toPickedLabelRef.current = null; setToResults([]); setToOpen(false); setToError(null); } else { setPlaceQuery(''); pickedLabelRef.current = null; setPickedLabel(null); setPlaceResults([]); setPlaceOpen(false); setPlaceError(null); } }}
          placeholder={travelMode ? "To" : "Search for a place (e.g., MVP Colony, Visakhapatnam)…"}
        />
        {(travelMode ? toSearching : placeSearching) && (
          <p className="absolute left-3 top-full mt-1 text-[11px] text-muted-foreground flex items-center gap-1.5 z-20">
            <Loader2 className="h-3 w-3 animate-spin" /> Searching places…
          </p>
        )}
        {(travelMode ? toError : placeError) && (
          <p className="absolute left-3 top-full mt-1 text-[11px] text-red-600 font-medium z-20">{travelMode ? toError : placeError}</p>
        )}
        {(travelMode ? toOpen : placeOpen) && !(travelMode ? toSearching : placeSearching) && (travelMode ? toResults : placeResults).length > 0 && (
            <div className="scrollbar-none absolute z-20 left-0 right-0 bottom-full mb-1 sm:bottom-auto sm:top-full sm:mt-1 bg-white border-2 border-black rounded-none shadow-[0_6px_0_0_rgba(0,0,0,0.2)] max-h-44 sm:max-h-56 overflow-y-auto">
              {(travelMode ? toResults : placeResults).map((r, i) => (
                <button
                  key={`${r.lat}-${r.lng}-${i}`}
                  type="button"
                  onClick={() => travelMode ? handlePickTo(r) : handlePickPlace(r)}
                  className="w-full flex items-start gap-2 px-3 py-2.5 text-left text-xs font-medium text-black hover:bg-blue-50 border-b border-slate-100 last:border-b-0"
                >
                  <MapPin className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-red-500" />
                  <span className="leading-snug">{r.label}</span>
                </button>
              ))}
            </div>
        )}
      </div>
    </div>
  );

  const footer = (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        className="!w-full !h-14 sm:!h-16 !text-base !font-black !bg-blue-600 hover:!bg-blue-700 !text-white !rounded-2xl !border-0 !shadow-none !transition-all !duration-150 disabled:!opacity-50 !transform !relative !overflow-hidden group touch-manipulation select-none"
        onClick={handleConfirm}
        disabled={confirming || pinAtDefault || (travelMode && !(fromPosition && toPosition))}
      >
        {/* Physical button depth effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent rounded-2xl pointer-events-none" />
        {/* Shimmer effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none rounded-2xl" />
        {confirming ? (
          <div className="flex items-center justify-center space-x-2 relative z-10">
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
            <span className="text-white">Working…</span>
          </div>
        ) : (
          <div className="flex items-center justify-center space-x-2 relative z-10">
            <MapPin className="mr-1 h-5 w-5" />
            <span className="text-white">{travelMode ? 'Confirm' : 'Use this location'}</span>
          </div>
        )}
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="!z-[70] h-[86vh] max-h-[86vh] rounded-t-2xl border-t-2 border-black px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-[calc(0.5rem+env(safe-area-inset-top,0px))] sm:p-5 flex flex-col gap-2 overflow-visible [&>button:last-child]:!hidden"
        >
          {/* Grab handle — the sheet sits below the browser's own top bar now,
              so this reads as a sheet rather than a cut-off page. */}
          <span aria-hidden="true" className="mx-auto -mt-0.5 h-1 w-9 flex-shrink-0 rounded-full bg-slate-300" />
          <SheetHeader className="space-y-0.5">
            {/* The sheet's own floating close button is hidden — it sat over the
                Use my location button. This one lives in the title row instead. */}
            <div className="flex items-center justify-between gap-3">
              <SheetTitle className="min-w-0 truncate text-[19px] font-black leading-tight tracking-[-0.02em] text-black">{title}</SheetTitle>
            </div>
            <SheetDescription className="sr-only">
              Use my location or pick a point on the map, then confirm.
            </SheetDescription>
          </SheetHeader>
          <div className="scrollbar-none flex-1 min-h-0 flex flex-col overflow-y-auto">{mapBlock}</div>
          {footer}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-2xl w-[calc(100%-2rem)] sm:w-full border-2 border-black rounded-2xl p-4 sm:p-6 gap-3 overflow-visible [&>button:last-child]:!hidden">
        <DialogHeader>
          <DialogTitle className="text-xl font-black tracking-[-0.02em] text-black">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Use my location or pick a point on the map, then confirm.
          </DialogDescription>
        </DialogHeader>
        {mapBlock}
        <DialogFooter className="gap-2 sm:gap-0">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
