/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  state?: string;
  country?: string;
  confidence: 'exact' | 'locality' | 'regional';
}

export interface GeocodeOptions {
  destination: string;
  startingLocation?: string;
  country?: string;
  isDomestic?: boolean;
}

// Regional bounding boxes and centerpoints for deterministic safe regional fallbacks
interface RegionBounds {
  name: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  centerLat: number;
  centerLng: number;
}

const REGION_BOUNDS: Record<string, RegionBounds> = {
  kerala: {
    name: 'Kerala, India',
    minLat: 8.35,
    maxLat: 12.75,
    minLng: 74.95,
    maxLng: 77.35,
    centerLat: 10.15,
    centerLng: 76.45,
  },
  tamilnadu: {
    name: 'Tamil Nadu, India',
    minLat: 8.15,
    maxLat: 13.45,
    minLng: 76.85,
    maxLng: 80.25,
    centerLat: 11.12,
    centerLng: 78.65,
  },
  karnataka: {
    name: 'Karnataka, India',
    minLat: 11.60,
    maxLat: 18.45,
    minLng: 74.10,
    maxLng: 78.55,
    centerLat: 15.31,
    centerLng: 75.71,
  },
  goa: {
    name: 'Goa, India',
    minLat: 14.90,
    maxLat: 15.80,
    minLng: 73.70,
    maxLng: 74.30,
    centerLat: 15.29,
    centerLng: 74.12,
  },
  maharashtra: {
    name: 'Maharashtra, India',
    minLat: 15.60,
    maxLat: 22.00,
    minLng: 72.60,
    maxLng: 80.90,
    centerLat: 19.75,
    centerLng: 75.71,
  },
  northindia: {
    name: 'North India',
    minLat: 26.00,
    maxLat: 34.50,
    minLng: 74.00,
    maxLng: 80.50,
    centerLat: 30.50,
    centerLng: 77.20,
  },
  southindia: {
    name: 'South India',
    minLat: 8.20,
    maxLat: 15.50,
    minLng: 75.00,
    maxLng: 80.20,
    centerLat: 11.50,
    centerLng: 77.50,
  },
  india: {
    name: 'India',
    minLat: 8.50,
    maxLat: 32.00,
    minLng: 69.50,
    maxLng: 88.50,
    centerLat: 20.59,
    centerLng: 78.96,
  },
  europe: {
    name: 'Western Europe',
    minLat: 36.00,
    maxLat: 58.00,
    minLng: -9.00,
    maxLng: 24.00,
    centerLat: 48.85,
    centerLng: 2.35,
  },
  northamerica: {
    name: 'North America',
    minLat: 25.00,
    maxLat: 50.00,
    minLng: -124.00,
    maxLng: -70.00,
    centerLat: 37.09,
    centerLng: -95.71,
  },
  eastasia: {
    name: 'East Asia',
    minLat: 22.00,
    maxLat: 44.00,
    minLng: 115.00,
    maxLng: 142.00,
    centerLat: 35.67,
    centerLng: 139.65,
  },
  southeastasia: {
    name: 'Southeast Asia',
    minLat: -8.50,
    maxLat: 20.00,
    minLng: 98.00,
    maxLng: 120.00,
    centerLat: 7.50,
    centerLng: 105.00,
  },
};

// Clean destination string by stripping common prefixes/suffixes
export function cleanLocationName(raw: string): string {
  if (!raw) return '';
  let clean = raw.trim();
  // Remove "Solo escape to", "Family escape to", "Trip to", "Escape to", etc.
  clean = clean.replace(/^(?:solo|family|friends|group)?\s*(?:escape|trip|vacation|tour|journey|travel)\s+(?:to|in|at)\s+/i, '');
  clean = clean.replace(/\s+(?:trip|tour|vacation|getaway|package)$/i, '');
  return clean.trim();
}

// Detect region context from text (state/country)
function detectRegionKey(destText: string, originText: string = ''): string {
  const combined = `${destText} ${originText}`.toLowerCase();

  // Kerala keywords
  if (
    combined.includes('kerala') || combined.includes('munnar') || combined.includes('kochi') ||
    combined.includes('cochin') || combined.includes('wayanad') || combined.includes('alleppey') ||
    combined.includes('alappuzha') || combined.includes('varkala') || combined.includes('kovalam') ||
    combined.includes('trivandrum') || combined.includes('thiruvananthapuram') || combined.includes('thekkady') ||
    combined.includes('kumarakom') || combined.includes('bekal') || combined.includes('athirappilly') ||
    combined.includes('vagamon') || combined.includes('idukki') || combined.includes('marayoor')
  ) {
    return 'kerala';
  }

  // Tamil Nadu keywords
  if (
    combined.includes('tamil nadu') || combined.includes('tamilnadu') || combined.includes('chennai') ||
    combined.includes('madurai') || combined.includes('tirunelveli') || combined.includes('palayamkottai') ||
    combined.includes('agasthiyar') || combined.includes('agasthiyar falls') || combined.includes('papanasam') ||
    combined.includes('courtallam') || combined.includes('kutralam') || combined.includes('kodaikanal') ||
    combined.includes('ooty') || combined.includes('nilgiris') || combined.includes('coimbatore') ||
    combined.includes('rameswaram') || combined.includes('kanyakumari') || combined.includes('thanjavur') ||
    combined.includes('trichy') || combined.includes('tiruchirappalli') || combined.includes('salem') ||
    combined.includes('pondicherry') || combined.includes('puducherry') || combined.includes('yercaud') ||
    combined.includes('manimuthar') || combined.includes('kalakkad') || combined.includes('kumbakonam') ||
    combined.includes('mahabalipuram') || combined.includes('chidambaram')
  ) {
    return 'tamilnadu';
  }

  // Karnataka keywords
  if (
    combined.includes('karnataka') || combined.includes('bangalore') || combined.includes('bengaluru') ||
    combined.includes('mysore') || combined.includes('mysuru') || combined.includes('coorg') ||
    combined.includes('madikeri') || combined.includes('hampi') || combined.includes('gokarna') ||
    combined.includes('chikmagalur') || combined.includes('kabini') || combined.includes('dandeli')
  ) {
    return 'karnataka';
  }

  // Goa keywords
  if (combined.includes('goa') || combined.includes('panaji') || combined.includes('calangute')) {
    return 'goa';
  }

  // Maharashtra keywords
  if (
    combined.includes('maharashtra') || combined.includes('mumbai') || combined.includes('pune') ||
    combined.includes('lonavala') || combined.includes('mahabaleshwar') || combined.includes('alibaug') ||
    combined.includes('nashik') || combined.includes('shirdi') || combined.includes('ajanta') || combined.includes('ellora')
  ) {
    return 'maharashtra';
  }

  // North India keywords
  if (
    combined.includes('delhi') || combined.includes('manali') || combined.includes('shimla') ||
    combined.includes('ladakh') || combined.includes('leh') || combined.includes('srinagar') ||
    combined.includes('kashmir') || combined.includes('rishikesh') || combined.includes('haridwar') ||
    combined.includes('nainital') || combined.includes('mussoorie') || combined.includes('dharamshala') ||
    combined.includes('amritsar') || combined.includes('agra') || combined.includes('jaipur') ||
    combined.includes('udaipur') || combined.includes('jodhpur') || combined.includes('jaisalmer') ||
    combined.includes('varanasi') || combined.includes('spiti') || combined.includes('himachal') ||
    combined.includes('uttarakhand') || combined.includes('rajasthan')
  ) {
    return 'northindia';
  }

  // General India / Indian domestic context
  if (
    combined.includes('india') || combined.includes('domestic') ||
    combined.includes('tamil') || combined.includes('kerala') || combined.includes('karnataka') ||
    combined.includes('andhra') || combined.includes('telangana') || combined.includes('hyderabad') ||
    combined.includes('kolkata') || combined.includes('bhubaneswar') || combined.includes('assam') ||
    combined.includes('guwahati') || combined.includes('sikkim') || combined.includes('gangtok')
  ) {
    return 'india';
  }

  // Western Europe
  if (
    combined.includes('france') || combined.includes('paris') || combined.includes('london') ||
    combined.includes('uk') || combined.includes('england') || combined.includes('italy') ||
    combined.includes('rome') || combined.includes('venice') || combined.includes('spain') ||
    combined.includes('barcelona') || combined.includes('madrid') || combined.includes('germany') ||
    combined.includes('berlin') || combined.includes('munich') || combined.includes('amsterdam') ||
    combined.includes('switzerland') || combined.includes('zurich') || combined.includes('geneva') ||
    combined.includes('austria') || combined.includes('vienna') || combined.includes('portugal') ||
    combined.includes('greece') || combined.includes('athens')
  ) {
    return 'europe';
  }

  // North America
  if (
    combined.includes('usa') || combined.includes('united states') || combined.includes('america') ||
    combined.includes('new york') || combined.includes('california') || combined.includes('san francisco') ||
    combined.includes('los angeles') || combined.includes('seattle') || combined.includes('canada') ||
    combined.includes('toronto') || combined.includes('vancouver') || combined.includes('hawaii')
  ) {
    return 'northamerica';
  }

  // East Asia
  if (
    combined.includes('japan') || combined.includes('tokyo') || combined.includes('kyoto') ||
    combined.includes('osaka') || combined.includes('korea') || combined.includes('seoul') ||
    combined.includes('china') || combined.includes('beijing') || combined.includes('shanghai')
  ) {
    return 'eastasia';
  }

  // Southeast Asia
  if (
    combined.includes('thailand') || combined.includes('bangkok') || combined.includes('phuket') ||
    combined.includes('bali') || combined.includes('indonesia') || combined.includes('singapore') ||
    combined.includes('malaysia') || combined.includes('kuala lumpur') || combined.includes('vietnam') ||
    combined.includes('hanoi') || combined.includes('cambodia') || combined.includes('philippines')
  ) {
    return 'southeastasia';
  }

  return 'india'; // Default fallback domain
}

// Bounded deterministic coordinate generation within a valid region
function generateBoundedRegionCoord(cleanDest: string, regionKey: string): GeocodeResult {
  const bounds = REGION_BOUNDS[regionKey] || REGION_BOUNDS.india;

  // Compute deterministic hash from destination string
  let hash = 0;
  for (let i = 0; i < cleanDest.length; i++) {
    hash = cleanDest.charCodeAt(i) + ((hash << 5) - hash);
  }
  const posHash = Math.abs(hash);

  // Derive offset within bounds (staying safely inside bounding box with 15% inner margin)
  const latSpan = (bounds.maxLat - bounds.minLat) * 0.7;
  const lngSpan = (bounds.maxLng - bounds.minLng) * 0.7;

  const latOffset = ((posHash % 1000) / 1000) * latSpan - (latSpan / 2);
  const lngOffset = (((posHash >> 3) % 1000) / 1000) * lngSpan - (lngSpan / 2);

  const lat = Number((bounds.centerLat + latOffset).toFixed(5));
  const lng = Number((bounds.centerLng + lngOffset).toFixed(5));

  return {
    lat,
    lng,
    displayName: `${cleanDest}, ${bounds.name}`,
    state: regionKey,
    country: bounds.name,
    confidence: 'regional',
  };
}

// Primary Geocoding with Nominatim API
async function queryNominatim(query: string, countryCodes?: string): Promise<GeocodeResult | null> {
  try {
    let url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=3&addressdetails=1`;
    if (countryCodes) {
      url += `&countrycodes=${encodeURIComponent(countryCodes)}`;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(url, {
      headers: { 'User-Agent': 'TripMateAI-Geocoder/2.0' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data: any = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const item = data[0];
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);
        if (!isNaN(lat) && !isNaN(lng)) {
          return {
            lat,
            lng,
            displayName: item.display_name || query,
            state: item.address?.state || item.address?.region,
            country: item.address?.country,
            confidence: 'exact',
          };
        }
      }
    }
  } catch {
    // Timeout or network limit -> gracefully continue to next strategy
  }
  return null;
}

// Secondary Geocoding with Komoot Photon API (with optional proximity bias)
async function queryPhoton(query: string, biasLat?: number, biasLng?: number): Promise<GeocodeResult | null> {
  try {
    let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=3`;
    if (typeof biasLat === 'number' && typeof biasLng === 'number') {
      url += `&lat=${biasLat}&lon=${biasLng}`;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data: any = await res.json();
      if (data && data.features && Array.isArray(data.features) && data.features.length > 0) {
        const feat = data.features[0];
        const [lon, lat] = feat.geometry.coordinates;
        if (typeof lat === 'number' && typeof lon === 'number') {
          const props = feat.properties || {};
          const name = props.name || props.city || query;
          const state = props.state;
          const country = props.country;
          const displayName = [name, props.district, state, country].filter(Boolean).join(', ');
          return {
            lat,
            lng: lon,
            displayName,
            state,
            country,
            confidence: 'exact',
          };
        }
      }
    }
  } catch {
    // Timeout or network limit -> gracefully continue
  }
  return null;
}

/**
 * Main Location Resolution Engine
 * Dynamically resolves BOTH major cities and local attractions/landmarks
 * using origin context, hierarchical query expansion, and strict regional bounding fallbacks.
 */
export async function resolveLocationCoordinates(options: GeocodeOptions): Promise<GeocodeResult> {
  const rawDest = options.destination || '';
  const rawOrigin = options.startingLocation || '';
  const rawCountry = options.country || '';
  const isDomestic = options.isDomestic !== false;

  const cleanDest = cleanLocationName(rawDest);
  const cleanOrigin = cleanLocationName(rawOrigin);

  if (!cleanDest) {
    return generateBoundedRegionCoord('Unknown Destination', 'india');
  }

  // 1. Detect region key & contextual country code
  const regionKey = detectRegionKey(cleanDest, cleanOrigin);
  const isIndia = ['kerala', 'tamilnadu', 'karnataka', 'goa', 'maharashtra', 'northindia', 'southindia', 'india'].includes(regionKey);
  const countryCode = isIndia ? 'in' : (regionKey === 'europe' ? 'fr,gb,it,es,de,nl,ch,at,gr,pt' : undefined);

  // 2. Build prioritized contextual search queries
  // Example 1: Destination "Agasthiyar Falls", Origin "Palayamkottai"
  // -> "Agasthiyar Falls, Tirunelveli", "Agasthiyar Falls, Tamil Nadu", "Agasthiyar Falls, India", "Agasthiyar Falls"
  // Example 2: Destination "Munnar", Origin "Tirunelveli"
  // -> "Munnar, Kerala", "Munnar, India", "Munnar"
  const queries: string[] = [];

  // Check if destination already has commas
  const destParts = cleanDest.split(',').map(p => p.trim());
  if (destParts.length > 1) {
    queries.push(cleanDest);
  }

  // If origin is known and differs from destination, try combining if in same region or state
  if (cleanOrigin && cleanOrigin.toLowerCase() !== cleanDest.toLowerCase()) {
    queries.push(`${cleanDest}, ${cleanOrigin}`);
  }

  // Add state/region contextual query
  if (regionKey === 'kerala') {
    queries.push(`${cleanDest}, Kerala, India`);
    queries.push(`${cleanDest}, Kerala`);
  } else if (regionKey === 'tamilnadu') {
    queries.push(`${cleanDest}, Tamil Nadu, India`);
    queries.push(`${cleanDest}, Tamil Nadu`);
  } else if (regionKey === 'karnataka') {
    queries.push(`${cleanDest}, Karnataka, India`);
  } else if (regionKey === 'maharashtra') {
    queries.push(`${cleanDest}, Maharashtra, India`);
  } else if (regionKey === 'goa') {
    queries.push(`${cleanDest}, Goa, India`);
  }

  // Add country contextual query
  if (isIndia) {
    queries.push(`${cleanDest}, India`);
  } else if (rawCountry && rawCountry.toLowerCase() !== 'international' && rawCountry.toLowerCase() !== 'domestic') {
    queries.push(`${cleanDest}, ${rawCountry}`);
  }

  // Standalone query
  queries.push(cleanDest);

  // Deduplicate queries preserving order
  const uniqueQueries = Array.from(new Set(queries));

  // 3. Execute Geocoding queries in sequence/parallel
  for (const q of uniqueQueries) {
    // Try Nominatim
    const res = await queryNominatim(q, countryCode);
    if (res) {
      // Validate that coordinate does not grossly violate the expected region
      if (isIndia) {
        if (res.lat >= 6.0 && res.lat <= 38.0 && res.lng >= 68.0 && res.lng <= 98.0) {
          // If destination is Kerala, verify coordinate is roughly in South India
          if (regionKey === 'kerala' && (res.lat < 7.0 || res.lat > 15.0 || res.lng < 74.0 || res.lng > 79.0)) {
            // Out of bounds for Kerala -> skip and check next query
            continue;
          }
          // If destination is Tamil Nadu, verify coordinate is in South India
          if (regionKey === 'tamilnadu' && (res.lat < 7.5 || res.lat > 16.0 || res.lng < 75.5 || res.lng > 82.0)) {
            continue;
          }
          return res;
        }
      } else {
        return res;
      }
    }

    // Try Photon
    const biasCenter = REGION_BOUNDS[regionKey];
    const photonRes = await queryPhoton(q, biasCenter?.centerLat, biasCenter?.centerLng);
    if (photonRes) {
      if (isIndia) {
        if (photonRes.lat >= 6.0 && photonRes.lat <= 38.0 && photonRes.lng >= 68.0 && photonRes.lng <= 98.0) {
          if (regionKey === 'kerala' && (photonRes.lat < 7.0 || photonRes.lat > 15.0 || photonRes.lng < 74.0 || photonRes.lng > 79.0)) {
            continue;
          }
          if (regionKey === 'tamilnadu' && (photonRes.lat < 7.5 || photonRes.lat > 16.0 || photonRes.lng < 75.5 || photonRes.lng > 82.0)) {
            continue;
          }
          return photonRes;
        }
      } else {
        return photonRes;
      }
    }
  }

  // 4. Locality Fallback: If exact landmark wasn't directly indexed, geocode starting location or parent district/state
  if (cleanOrigin && cleanOrigin.toLowerCase() !== cleanDest.toLowerCase()) {
    const originGeo = await queryNominatim(`${cleanOrigin}, India`, countryCode);
    if (originGeo) {
      // Apply a slight deterministic localized displacement (within ~10 km radius) so landmark is anchored to the parent locality
      let hash = 0;
      for (let i = 0; i < cleanDest.length; i++) {
        hash = cleanDest.charCodeAt(i) + ((hash << 5) - hash);
      }
      const latOffset = ((Math.abs(hash) % 100) / 100 - 0.5) * 0.12; // ~6km
      const lngOffset = (((Math.abs(hash >> 2)) % 100) / 100 - 0.5) * 0.12;

      return {
        lat: Number((originGeo.lat + latOffset).toFixed(5)),
        lng: Number((originGeo.lng + lngOffset).toFixed(5)),
        displayName: `${cleanDest} (Near ${originGeo.displayName})`,
        state: originGeo.state,
        country: originGeo.country,
        confidence: 'locality',
      };
    }
  }

  // 5. Regional Bounded Fallback: Guaranteed to place coordinates inside the genuine region/state/country
  return generateBoundedRegionCoord(cleanDest, regionKey);
}
