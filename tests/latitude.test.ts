import { describe, expect, it } from "vitest";
import { authalicLat, authalicZ, geodeticLat, GEODETIC, geodeticSin, latitudeOf } from "../src/latitude.js";

const D2R = Math.PI / 180;
const WGS84 = latitudeOf({ lat: "authalic" });
const GRS80 = latitudeOf({ lat: "authalic", ellipsoid: "GRS80" });

/** Authalic latitude by Snyder's series (1987, eq. 3-18), independent of the closed form. */
function authalicSeries(latDeg: number, e2: number): number {
  const p = latDeg * D2R, e4 = e2 * e2, e6 = e4 * e2;
  return (p - (e2 / 3 + (31 * e4) / 180 + (59 * e6) / 560) * Math.sin(2 * p)
    + ((17 * e4) / 360 + (61 * e6) / 1260) * Math.sin(4 * p)
    - ((383 * e6) / 45360) * Math.sin(6 * p)) / D2R;
}

describe("latitudeOf", () => {
  it("reads a missing lat as geodetic, and a missing ellipsoid as WGS84", () => {
    expect(latitudeOf({})).toBe(GEODETIC);
    expect(latitudeOf({ lat: "geodetic" })).toBe(GEODETIC);
    expect(WGS84.authalic).toBe(true);
    expect(WGS84.ellipsoid).toBe("WGS84");
    expect(GRS80.ellipsoid).toBe("GRS80");
  });
  it("refuses values the SPEC does not name, rather than drawing in the wrong place", () => {
    expect(() => latitudeOf({ lat: "geocentric" })).toThrow(/lat/);
    expect(() => latitudeOf({ lat: "authalic", ellipsoid: "Bessel" })).toThrow(/ellipsoid/);
  });
});

describe("authalic latitude", () => {
  it("matches Snyder's series on WGS84", () => {
    for (let lat = -90; lat <= 90; lat += 2.5) expect(authalicLat(lat, WGS84)).toBeCloseTo(authalicSeries(lat, WGS84.e2), 7);
  });
  it("gives the offsets the issue lists (geodetic minus authalic)", () => {
    // 0.1215° in Tokyo (13.5 km on the ground; the issue rounds it to 0.122°).
    expect(35.68 - authalicLat(35.68, WGS84)).toBeCloseTo(0.122, 2); // Tokyo
    expect(43.07 - authalicLat(43.07, WGS84)).toBeCloseTo(0.128, 3); // Sapporo
    expect(-17.7 - authalicLat(-17.7, WGS84)).toBeCloseTo(-0.074, 3); // Tahiti
    expect((35.68 - authalicLat(35.68, WGS84)) * 111.0).toBeCloseTo(13.5, 1); // km
  });
  it("keeps the equator and the poles, and is odd", () => {
    expect(authalicZ(0, WGS84)).toBe(0);
    expect(authalicZ(1, WGS84)).toBeCloseTo(1, 15);
    expect(authalicZ(-0.3, WGS84)).toBeCloseTo(-authalicZ(0.3, WGS84), 15);
  });
  it("turns back into the geodetic latitude", () => {
    for (let s = -1; s <= 1; s += 1 / 64) expect(geodeticSin(authalicZ(s, WGS84), WGS84)).toBeCloseTo(s, 14);
    for (let lat = -89; lat <= 89; lat += 7) expect(geodeticLat(authalicLat(lat, WGS84), WGS84)).toBeCloseTo(lat, 11);
  });
  it("differs between WGS84 and GRS80 by about 1e-11 rad at most (SPEC section 2)", () => {
    let most = 0;
    for (let lat = -90; lat <= 90; lat += 0.5) most = Math.max(most, Math.abs(authalicLat(lat, WGS84) - authalicLat(lat, GRS80)) * D2R);
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(1.2e-11);
  });
  it("leaves geodetic bundles as they are", () => {
    expect(authalicZ(0.5, GEODETIC)).toBe(0.5);
    expect(geodeticSin(0.5, GEODETIC)).toBe(0.5);
    expect(authalicLat(35.68, GEODETIC)).toBe(35.68);
  });
});
