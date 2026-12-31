export function getEnquiryCoordinates(enquiry: {
  latitude?: unknown;
  longitude?: unknown;
}): { lat: number; lng: number } | null {
  const rawLat = enquiry.latitude;
  const rawLng = enquiry.longitude;
  if (rawLat === null || rawLat === undefined || rawLat === '' || rawLng === null || rawLng === undefined || rawLng === '') return null;
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return { lat, lng };
}
