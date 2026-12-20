import { encodeTile } from "@maplibre/mlt";
import { PbfReader } from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { describe, expect, it } from "vitest";
import { EqualTilesArchive } from "../src/archive.ts";
import { coverBounds } from "../src/cover.ts";
import { healpixCrs, lonLatToPlane, planeToLonLat } from "../src/healpix-crs.ts";
import { authalicLat, geodeticLat, GEODETIC, latitudeOf } from "../src/latitude.ts";
import { faceToMercator } from "../src/projected.ts";
import { cellOf, lonLatToNest, lonLatToXYF, xyfToLonLat } from "../src/vendor/healpix.ts";

const WGS84 = latitudeOf({ lat: "authalic" });
const mercY = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI);
const TOKYO: [number, number] = [139.7671, 35.6812];

describe("faceToMercator on an authalic bundle", () => {
  it("puts a face point back at its geodetic latitude", () => {
    for (const [lon, lat] of [TOKYO, [-149.5, -17.7], [10, 70], [-60, -80], [0.3, 0.1]]) {
      const f = lonLatToXYF(lon, authalicLat(lat, WGS84));
      const m = faceToMercator(f.face, f.x, f.y, [0, 0], WGS84);
      expect(m[1]).toBeCloseTo(mercY(lat), 12);
      expect(m[0]).toBeCloseTo((lon + 180) / 360, 12);
    }
  });
  it("is unchanged on geodetic bundles", () => {
    const f = lonLatToXYF(...TOKYO);
    expect(faceToMercator(f.face, f.x, f.y, [0, 0], GEODETIC)).toEqual(faceToMercator(f.face, f.x, f.y, [0, 0]));
    expect(faceToMercator(f.face, f.x, f.y, [0, 0])[1]).toBeCloseTo(mercY(TOKYO[1]), 12);
  });
});

describe("coverBounds on an authalic bundle", () => {
  it("finds the cell under a place by its authalic latitude", () => {
    const order = 10, [lon, lat] = TOKYO, d = 1e-5;
    const b = { west: lon - d, east: lon + d, south: lat - d, north: lat + d };
    const authalic = lonLatToNest(lon, authalicLat(lat, WGS84), order);
    expect(authalic).not.toBe(lonLatToNest(lon, lat, order)); // 13 km apart: different cells
    expect(coverBounds(order, b, WGS84)).toEqual([authalic]);
    expect(coverBounds(order, b)).toEqual([lonLatToNest(lon, lat, order)]);
  });
});

describe("EqualTilesArchive on an authalic bundle", () => {
  const order = 9;
  /** One point at the centre of each source tile. */
  const archive = (lat?: string) => new EqualTilesArchive("https://example.test/a", {
    index: { minOrder: order, maxOrder: order, extent: 4096, layers: ["p"], faces: Array.from({ length: 12 }, (_, f) => ({ face: f, file: "" })), ...(lat ? { lat } : {}) } as never,
    readTile: async (f, o, x, y) => encodeTile([{ name: "p", extent: 4096, features: [{ geometry: { type: "Point", coordinates: [2048, 2048] }, properties: { cell: `${f}/${o}/${x}/${y}` } }] }]),
  });
  /** The Mercator tile at z and the geodetic position of `cell`'s centre read as `lat`. */
  const centreOf = (cell: { face: number; ix: number; iy: number }, l: typeof WGS84) => {
    const n = 2 ** order, ll = xyfToLonLat(cell.face, (cell.ix + 0.5) / n, (cell.iy + 0.5) / n);
    return [ll[0], geodeticLat(ll[1], l)] as [number, number];
  };
  const tileAt = (z: number, [lon, lat]: [number, number]) => [Math.floor(((lon + 180) / 360) * 2 ** z), Math.floor(mercY(lat) * 2 ** z)];

  it("draws a tile's content at the geodetic place of its authalic cell", async () => {
    const cell = cellOf(order, lonLatToNest(TOKYO[0], authalicLat(TOKYO[1], WGS84), order));
    const where = centreOf(cell, WGS84), z = 12, [x, y] = tileAt(z, where);
    const layer = new VectorTile(new PbfReader(await archive("authalic").mercatorTile(z, x, y))).layers.p;
    const names = Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties.cell);
    expect(names).toContain(`${cell.face}/${order}/${cell.ix}/${cell.iy}`);
    // The point sits where the geodetic latitude of the cell centre falls in the tile (to a unit of 4096).
    const i = names.indexOf(`${cell.face}/${order}/${cell.ix}/${cell.iy}`);
    const [[p]] = layer.feature(i).loadGeometry();
    expect(p.y).toBeCloseTo((mercY(where[1]) * 2 ** z - y) * 4096, -0.5);
    expect(p.x).toBeCloseTo((((where[0] + 180) / 360) * 2 ** z - x) * 4096, -0.5);
  });
  it("draws it 13 km off when the same tiles are read as geodetic", async () => {
    const cell = cellOf(order, lonLatToNest(TOKYO[0], authalicLat(TOKYO[1], WGS84), order));
    const z = 12, [x, y] = tileAt(z, centreOf(cell, WGS84));
    const layer = new VectorTile(new PbfReader(await archive().mercatorTile(z, x, y))).layers.p;
    const names = Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties.cell);
    expect(names).not.toContain(`${cell.face}/${order}/${cell.ix}/${cell.iy}`);
  });
  it("does not draw a bundle whose lat it does not know", async () => {
    await expect(archive("geocentric").mercatorTile(12, 3638, 1612)).rejects.toThrow(/lat/);
  });
});

describe("healpixCrs on an authalic bundle", () => {
  it("places a lon/lat by its authalic latitude, and back", () => {
    const crs = healpixCrs("custom:healpix-authalic", WGS84);
    const [lon, lat] = TOKYO;
    const [u, v] = lonLatToPlane(lon, authalicLat(lat, WGS84));
    const xy = crs.projection.forward([lon, lat]);
    expect(xy[0] / 6371008.8 / Math.sqrt(Math.PI / 3)).toBeCloseTo(u, 12);
    expect(xy[1] / 6371008.8 / Math.sqrt(Math.PI / 3)).toBeCloseTo(v, 12);
    const back = crs.projection.inverse(xy)!;
    expect(back[0]).toBeCloseTo(lon, 9);
    expect(back[1]).toBeCloseTo(lat, 9);
    expect(lonLatToPlane(lon, lat, WGS84)).toEqual([u, v]);
    expect(planeToLonLat(u, v, WGS84)![1]).toBeCloseTo(lat, 9);
  });
});
