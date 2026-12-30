import { MapContainer, Marker, TileLayer } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type EnquiryLocationMapProps = {
  lat: number;
  lng: number;
  /** Enable pan/zoom controls — used in the full location popup. */
  interactive?: boolean;
  zoom?: number;
  className?: string;
  /** Use a smaller pin for small map thumbnails. */
  smallPin?: boolean;
};

// Red teardrop pin with a white core, drawn as a divIcon so the map preview
// matches the enquiry page instead of Leaflet's default blue marker image.
const makePinIcon = (width: number, height: number) => L.divIcon({
  className: "enqir-map-pin",
  html:
    `<svg width="${width}" height="${height}" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg">` +
    '<path d="M17 42.5s14.5-14.1 14.5-24.6A14.5 14.5 0 1 0 2.5 17.9C2.5 28.4 17 42.5 17 42.5Z" fill="#E11D2E" stroke="#ffffff" stroke-width="3"/>' +
    '<circle cx="17" cy="17.6" r="5.3" fill="#ffffff"/>' +
    "</svg>",
  iconSize: [width, height],
  iconAnchor: [width / 2, height - 2],
});
const pinIcon = makePinIcon(34, 44);
const smallPinIcon = makePinIcon(14, 18);

/**
 * Read-only map pinned to the coordinates the poster picked for an enquiry.
 * The preview (non-interactive) sits in the Location card; the popup renders
 * the interactive version of the same point.
 */
export default function EnquiryLocationMap({
  lat,
  lng,
  interactive = false,
  zoom = 16,
  className,
  smallPin = false,
}: EnquiryLocationMapProps) {
  const position: [number, number] = [lat, lng];

  return (
    <div className={className} aria-label="Enquiry location map">
      <MapContainer
        key={`${lat},${lng}`}
        center={position}
        zoom={zoom}
        dragging={interactive}
        scrollWheelZoom={interactive}
        doubleClickZoom={interactive}
        touchZoom={interactive}
        boxZoom={interactive}
        keyboard={interactive}
        zoomControl={interactive}
        attributionControl={false}
        className="h-full w-full"
        style={{ background: "#E8EDF3" }}
      >
        {/* Esri World Imagery: a full-colour satellite basemap instead of
            OpenStreetMap's muted tiles, with a transparent labels layer on top so
            the streets are still named. Both are keyless Esri endpoints. */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          maxZoom={20}
        />
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          maxZoom={20}
        />
        <Marker position={position} icon={smallPin ? smallPinIcon : pinIcon} />
      </MapContainer>
    </div>
  );
}
