// Uses OpenStreetMap Nominatim - free, no API key required
import { prisma } from '../prisma';

export interface GeoLocation {
  latitude: number;
  longitude: number;
  name: string;
}

export interface PlaceLabels {
  latitude: number;
  longitude: number;
  neighborhood: string;
  city: string;
  county: string;
  state: string;
  displayName: string;
}

interface NominatimAddress {
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state?: string;
}

function extractLabels(address: NominatimAddress, lat: number, lon: number, displayName: string): PlaceLabels {
  return {
    latitude: lat,
    longitude: lon,
    neighborhood: address.neighbourhood || address.suburb || '',
    city: address.city || address.town || address.village || '',
    county: address.county || '',
    state: address.state || '',
    displayName: displayName.split(',').slice(0, 3).join(',').trim(),
  };
}

export async function resolveLocation(lat: number, lon: number): Promise<PlaceLabels> {
  const cacheKey = `rev:${lat.toFixed(3)}:${lon.toFixed(3)}`;
  try {
    const cached = await prisma.locationCache.findUnique({ where: { cacheKey } });
    if (cached && new Date() < cached.expiresAt) {
      return {
        latitude: cached.latitude,
        longitude: cached.longitude,
        neighborhood: cached.neighborhood,
        city: cached.city,
        county: cached.county,
        state: cached.state,
        displayName: cached.displayName,
      };
    }
  } catch { /* ignore cache miss */ }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' } });
    if (!res.ok) throw new Error('Nominatim reverse error');
    const data = await res.json() as { address?: NominatimAddress; display_name?: string };
    const labels = extractLabels(data.address || {}, lat, lon, data.display_name || '');

    try {
      await prisma.locationCache.upsert({
        where: { cacheKey },
        create: { cacheKey, ...labels, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        update: { ...labels, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      });
    } catch { /* ignore cache write errors */ }

    return labels;
  } catch {
    return { latitude: lat, longitude: lon, neighborhood: '', city: '', county: '', state: '', displayName: '' };
  }
}

export async function geocodeQuery(query: string): Promise<GeoLocation | null> {
  try {
    const encoded = encodeURIComponent(query + ', USA');
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1&countrycodes=us`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' }
    });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string; display_name: string }>;
    if (!data || data.length === 0 || !data[0]) return null;
    const first = data[0];
    return {
      latitude: parseFloat(first.lat),
      longitude: parseFloat(first.lon),
      name: first.display_name.split(',').slice(0, 2).join(',').trim(),
    };
  } catch {
    return null;
  }
}

export async function geocodeZip(zip: string): Promise<(GeoLocation & { labels?: PlaceLabels }) | null> {
  const cacheKey = `zip:${zip}`;
  try {
    const cached = await prisma.locationCache.findUnique({ where: { cacheKey } });
    if (cached && new Date() < cached.expiresAt) {
      const labels: PlaceLabels = {
        latitude: cached.latitude,
        longitude: cached.longitude,
        neighborhood: cached.neighborhood,
        city: cached.city,
        county: cached.county,
        state: cached.state,
        displayName: cached.displayName,
      };
      return { latitude: cached.latitude, longitude: cached.longitude, name: cached.displayName || cached.city || zip, labels };
    }
  } catch { /* ignore */ }

  try {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${zip}&country=US&format=json&limit=1&addressdetails=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'LocalLore/1.0 (locallore@vibecode.dev)' } });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string; display_name: string; address?: NominatimAddress }>;
    if (!data || data.length === 0 || !data[0]) return null;
    const first = data[0];
    const lat = parseFloat(first.lat);
    const lon = parseFloat(first.lon);
    const labels = extractLabels(first.address || {}, lat, lon, first.display_name);
    const name = first.display_name.split(',').slice(0, 3).join(',').trim();

    try {
      await prisma.locationCache.upsert({
        where: { cacheKey },
        create: { cacheKey, ...labels, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
        update: { ...labels, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      });
    } catch { /* ignore */ }

    return { latitude: lat, longitude: lon, name, labels };
  } catch {
    return null;
  }
}

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3958.8;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
