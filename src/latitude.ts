/**
 * Which latitude a bundle's z = sin(latitude) is taken on (EqualTiles SPEC sections 2 and 7).
 *
 * Bundles made since 2026-12-20 use the authalic latitude ξ on WGS84 (or GRS80), so that every cell
 * of a level has the same area on the ellipsoid; older ones the geodetic latitude. index.json says
 * which: `"lat": "authalic" | "geodetic"` (missing: geodetic), `"ellipsoid": "WGS84" | "GRS80"`
 * (missing: WGS84). The two differ by up to 0.128° (about 14 km), so every place that turns a
 * latitude into z, or z back into a latitude, goes through here.
 *
 * The vendored HEALPix code (vendor/healpix.ts) takes z = sin(lat). Handing it the authalic latitude
 * instead of the geodetic one makes it follow the SPEC without changing it.
 */
export interface Latitude {
  /** z = sin(authalic latitude) rather than sin(geodetic latitude). */
  readonly authalic: boolean;
  readonly ellipsoid?: "WGS84" | "GRS80";
  /** First eccentricity squared (0 for geodetic bundles: nothing to convert). */
  readonly e2: number;
  readonly e: number;
  /** q at the pole, Snyder (1987) eq. 3-12. */
  readonly qp: number;
}

const D2R = Math.PI / 180, R2D = 180 / Math.PI;

/** z = sin(geodetic latitude): bundles made before 2026-12-08, and every index.json without `lat`. */
export const GEODETIC: Latitude = { authalic: false, e2: 0, e: 0, qp: 2 };

function authalicOn(ellipsoid: "WGS84" | "GRS80", f: number): Latitude {
  const e2 = f * (2 - f), e = Math.sqrt(e2);
  return { authalic: true, ellipsoid, e2, e, qp: (1 - e2) * (1 / (1 - e2) + Math.atanh(e) / e) };
}
/** Both have a = 6378137 m; only the flattening differs. */
const AUTHALIC = { WGS84: authalicOn("WGS84", 1 / 298.257223563), GRS80: authalicOn("GRS80", 1 / 298.257222101) };

/** The latitude of a bundle from its index.json. Throws on values the SPEC does not name. */
export function latitudeOf(index: { lat?: unknown; ellipsoid?: unknown }): Latitude {
  const { lat, ellipsoid } = index;
  if (lat === undefined || lat === "geodetic") {
    if (ellipsoid !== undefined && ellipsoid !== "WGS84" && ellipsoid !== "GRS80") throw new Error(`EqualTiles: unknown ellipsoid ${JSON.stringify(ellipsoid)} in index.json`);
    return GEODETIC;
  }
  if (lat !== "authalic") throw new Error(`EqualTiles: unknown lat ${JSON.stringify(lat)} in index.json (expected "authalic" or "geodetic")`);
  if (ellipsoid === undefined || ellipsoid === "WGS84") return AUTHALIC.WGS84;
  if (ellipsoid === "GRS80") return AUTHALIC.GRS80;
  throw new Error(`EqualTiles: unknown ellipsoid ${JSON.stringify(ellipsoid)} in index.json (expected "WGS84" or "GRS80")`);
}

/** Snyder (1987) eq. 3-12 as a function of s = sin(geodetic latitude). */
function q(s: number, l: Latitude): number {
  const es = l.e * s;
  return (1 - l.e2) * (s / (1 - es * es) + Math.atanh(es) / l.e);
}

/** z = sin(authalic latitude) from s = sin(geodetic latitude) (eq. 3-11); s itself on geodetic bundles. */
export function authalicZ(s: number, l: Latitude): number {
  if (!l.authalic) return s;
  return s >= 1 ? 1 : s <= -1 ? -1 : q(s, l) / l.qp;
}

/**
 * s = sin(geodetic latitude) from z = sin(authalic latitude), the inverse of authalicZ. Newton's
 * method from s = z: z is within e²/3 (0.0023) of s, and each step squares the error times about e²,
 * so two steps reach the last bits of a double.
 */
export function geodeticSin(z: number, l: Latitude): number {
  if (!l.authalic) return z;
  if (z >= 1) return 1;
  if (z <= -1) return -1;
  const target = z * l.qp, k = 2 * (1 - l.e2);
  let s = z;
  for (let i = 0; i < 2; i++) {
    const d = 1 - l.e2 * s * s;
    s -= ((q(s, l) - target) * d * d) / k; // dq/ds = 2 (1 - e²) / (1 - e² s²)²
  }
  return s > 1 ? 1 : s < -1 ? -1 : s;
}

/** Geodetic latitude (degrees) to the latitude the bundle's z is taken on. */
export function authalicLat(lat: number, l: Latitude): number {
  if (!l.authalic) return lat;
  return Math.asin(authalicZ(Math.sin(lat * D2R), l)) * R2D;
}

/** The latitude the bundle's z is taken on (degrees) back to the geodetic latitude. */
export function geodeticLat(lat: number, l: Latitude): number {
  if (!l.authalic) return lat;
  return Math.asin(geodeticSin(Math.sin(lat * D2R), l)) * R2D;
}
