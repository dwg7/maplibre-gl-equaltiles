import { encodeTile } from "@maplibre/mlt";
import { PbfReader } from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { describe, expect, it } from "vitest";
import { EqualTilesArchive, type ArchiveOptions, type EqualTilesIndex } from "../src/archive.ts";
import { chooseOrder, heldOrder } from "../src/cover.ts";
import { gridToTile, lonLatToPlane } from "../src/healpix-crs.ts";
import { tileBounds } from "../src/mercator.ts";
import { lonLatToXYF } from "../src/vendor/healpix.ts";

const faces = Array.from({ length: 12 }, (_, f) => ({ face: f, file: `face${f}.pmtiles` }));
const bundle = (minOrder: number, maxOrder: number, step?: unknown): EqualTilesIndex =>
  ({ minOrder, maxOrder, layers: ["earth", "roads"], faces, ...(step === undefined ? {} : { levels: { step } }) }) as EqualTilesIndex;
const [lon, lat] = [139.767, 35.681];
const mercator = (z: number): [number, number, number] => {
  const n = 2 ** z, r = (lat * Math.PI) / 180;
  return [z, Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * n)];
};
const grid = (z: number): [number, number, number] => {
  const [u, v] = lonLatToPlane(lon, lat), n = 2 ** (z - 3);
  return [z, Math.floor(u * n), Math.floor((1 - v) * n)];
};
const layersOf = (bytes: Uint8Array) => new VectorTile(new PbfReader(bytes)).layers;
// Just inside the tile: at order 0 a corner would be the pole, which has no longitude.
const square = { geometry: { type: "Polygon" as const, coordinates: [[[8, 8], [4088, 8], [4088, 4088], [8, 4088]]] as [number, number][][] } };

/** Every tile asked for exists here, with its order in `order`, so reads of orders not held show up. */
function archive(index: EqualTilesIndex, options: ArchiveOptions = {}) {
  const orders = new Set<number>();
  const a = new EqualTilesArchive("https://example.test/b", {
    ...options, index,
    readTile: async (_face, order) => {
      orders.add(order);
      return encodeTile(["earth", "roads"].map((name) => ({ name, extent: 4096, features: [{ ...square, properties: { order } }] })));
    },
  });
  return { a, orders };
}
const orderOf = (bytes: Uint8Array, layer: string) => layersOf(bytes)[layer]?.feature(0).properties.order;

const BAD_STEPS = [undefined, 1, 0, -2, 1.5, NaN, Infinity, "2", null, {}];

describe("heldOrder", () => {
  const all = Array.from({ length: 13 }, (_, k) => k);
  it("takes the finest order held that is coarser, or the coarsest that is finer", () => {
    expect(all.map((k) => heldOrder(k, bundle(0, 12, 2)))).toEqual([0, 0, 2, 2, 4, 4, 6, 6, 8, 8, 10, 10, 12]);
    expect(all.map((k) => heldOrder(k, bundle(2, 10, 4)))).toEqual([2, 2, 2, 2, 2, 2, 6, 6, 6, 6, 10, 10, 10]);
    expect(all.map((k) => heldOrder(k, bundle(2, 10, 4), true))).toEqual([2, 2, 2, 6, 6, 6, 6, 10, 10, 10, 10, 10, 10]);
  });
  it("never goes past the last order held when maxOrder is not one", () => {
    expect(heldOrder(12, bundle(2, 12, 4))).toBe(10);
    expect(heldOrder(11, bundle(2, 12, 4), true)).toBe(10);
  });
  it("leaves the order alone without a usable step", () => {
    for (const step of BAD_STEPS) for (const k of all) for (const up of [false, true]) expect(heldOrder(k, bundle(2, 10, step), up)).toBe(k);
    expect(heldOrder(5, { ...bundle(2, 10), levels: null } as never)).toBe(5);
  });
});

for (const [min, max, step, held] of [[0, 12, 2, [0, 2, 4, 6, 8, 10, 12]], [2, 10, 4, [2, 6, 10]], [2, 12, 4, [2, 6, 10]]] as const) {
  describe(`a bundle of orders ${min}-${max} with step ${step}`, () => {
    it("draws every Mercator zoom from the orders it holds", async () => {
      const { a, orders } = archive(bundle(min, max, step), { layerMaxOrder: { earth: 9 }, layerMinOrder: { roads: 5 } });
      for (let z = 0; z <= max + 3; z++) {
        const t = mercator(z), b = tileBounds(...t);
        expect(layersOf(await a.mercatorTile(...t)).earth, `z${z}`).toBeDefined();
        const fits = chooseOrder(z, (b.north + b.south) / 2, min, max, -0.5);
        expect((await a.plan(...t)).order).toBe(Math.max(...held.filter((k) => k <= fits)));
      }
      expect([...orders].filter((k) => !(held as readonly number[]).includes(k))).toEqual([]);
    });
    it("draws every grid zoom from the orders it holds", async () => {
      for (const wholeFeatures of [false, true]) {
        const { a, orders } = archive(bundle(min, max, step), { wholeFeatures });
        for (let z = min + 1; z <= max + 3; z++) expect(layersOf(await a.healpixTile(...grid(z))).earth, `z${z}`).toBeDefined();
        expect([...orders].filter((k) => !(held as readonly number[]).includes(k))).toEqual([]);
      }
    });
  });
}

describe("a bundle that holds every order", () => {
  it("gives the same tiles whatever unusable step it has", async () => {
    const run = async (step: unknown) => {
      const { a, orders } = archive(bundle(4, 12, step), { layerMaxOrder: { earth: 9 }, layerMinOrder: { roads: 7 } });
      const tiles: Uint8Array[] = [];
      for (let z = 4; z <= 15; z++) tiles.push(await a.mercatorTile(...mercator(z)), await a.healpixTile(...grid(z)));
      return { tiles, orders: [...orders].sort((p, q) => p - q) };
    };
    const plain = await run(undefined);
    expect(plain.orders).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const step of BAD_STEPS) expect(await run(step)).toEqual(plain);
  });
});

describe("layers read from another order", () => {
  it("layerMaxOrder goes to the next coarser order held", async () => {
    const tile = await archive(bundle(0, 12, 2), { layerMaxOrder: { earth: 9 } }).a.mercatorTile(...mercator(13));
    expect([orderOf(tile, "earth"), orderOf(tile, "roads")]).toEqual([8, 10]);
  });
  it("layerMinOrder goes to the next finer order held", async () => {
    const tile = await archive(bundle(0, 12, 2), { layerMinOrder: { earth: 5 } }).a.mercatorTile(...mercator(7));
    expect([orderOf(tile, "earth"), orderOf(tile, "roads")]).toEqual([6, 4]);
  });
});

describe("grid tiles of an order that is not held", () => {
  const f = lonLatToXYF(lon, lat);
  /** One point at (lon, lat), only at orders 2, 6 and 10. */
  const place = new EqualTilesArchive("https://example.test/p", {
    index: bundle(2, 10, 4),
    readTile: async (face, order, ix, iy) => {
      const n = 2 ** order;
      if (![2, 6, 10].includes(order) || face !== f.face || ix !== Math.floor(f.x * n) || iy !== Math.floor(f.y * n)) return undefined;
      return encodeTile([{ name: "places", extent: 4096, features: [{ geometry: { type: "Point", coordinates: [Math.round((f.x * n - ix) * 4096), Math.round((f.y * n - iy) * 4096)] }, properties: {} }] }]);
    },
  });
  it("puts a point where it belongs, in one tile only", async () => {
    const [u, v] = lonLatToPlane(lon, lat);
    for (const z of [10, 11, 12]) {
      const [, x, y] = grid(z), n = 2 ** (z - 3), s = 2 ** (z - 9);
      const [pt] = layersOf(await place.healpixTile(z, x, y)).places.feature(0).loadGeometry()[0];
      expect(Math.abs(pt.x - (u * n - x) * 4096)).toBeLessThanOrEqual(s);
      expect(Math.abs(pt.y - ((1 - v) * n - y) * 4096)).toBeLessThanOrEqual(s);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(layersOf(await place.healpixTile(z, x + dx, y + dy)).places).toBeUndefined();
    }
  });

  // One order-10 tile (grid z13) and its four grid z14 tiles; order 11 is not held.
  const [, gx, gy] = grid(13), t = gridToTile(13, gx, gy)!;
  const stored = (tiles: Record<string, object[]>, options: ArchiveOptions = {}) => new EqualTilesArchive("https://example.test/s", {
    ...options, index: bundle(0, 12, 2),
    readTile: async (face, order, ix, iy) => {
      const features = face === t.face && order === 10 ? tiles[`${ix - t.ix},${iy - t.iy}`] : undefined;
      return features && encodeTile([{ name: "roads", extent: 4096, features: features as never }]);
    },
  });
  it("keeps points on the tile's edges, each in one tile", async () => {
    const corners = [[0, 0], [4096, 0], [0, 4096], [4096, 4096], [2048, 2048]];
    const a = stored({ "0,0": corners.map((coordinates) => ({ geometry: { type: "Point", coordinates }, properties: {} })) });
    let count = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) count += layersOf(await a.healpixTile(14, gx * 2 + dx, gy * 2 + dy)).roads?.length ?? 0;
    expect(count).toBe(corners.length);
  });
  it("enlarges lines and polygons with holes, clipped to the buffer", async () => {
    // y points up in the source: the lower-left quarter is grid tile (0, 1).
    const a = stored({ "0,0": [
      { geometry: { type: "Polygon", coordinates: [[[100, 100], [3000, 100], [3000, 1000], [100, 1000]], [[200, 200], [200, 300], [300, 300], [300, 200]]] }, properties: {} },
      { geometry: { type: "LineString", coordinates: [[1000, 500], [4000, 500]] }, properties: {} },
    ] });
    const roads = layersOf(await a.healpixTile(14, gx * 2, gy * 2 + 1)).roads;
    const [outer, hole] = roads.feature(0).loadGeometry();
    const range = (ring: { x: number; y: number }[]) => [Math.min(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.x)), Math.min(...ring.map((p) => p.y)), Math.max(...ring.map((p) => p.y))];
    expect(range(outer)).toEqual([200, 4160, 4096 - 2000, 4096 - 200]);
    expect(range(hole)).toEqual([400, 600, 4096 - 600, 4096 - 400]);
    expect(range(roads.feature(1).loadGeometry()[0])).toEqual([2000, 4160, 3096, 3096]);
    expect(layersOf(await a.healpixTile(14, gx * 2, gy * 2)).roads).toBeUndefined();
  });
  it("with wholeFeatures, takes what reaches in from the neighbours of the tile it reads", async () => {
    const west = { "-1,0": [{ geometry: { type: "Polygon", coordinates: [[[4000, 1000], [4200, 1000], [4200, 1200], [4000, 1200]]] }, properties: {} }] };
    const ring = layersOf(await stored(west, { wholeFeatures: true }).healpixTile(14, gx * 2, gy * 2 + 1)).roads.feature(0).loadGeometry()[0];
    expect([Math.min(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.x))]).toEqual([-64, 208]);
    expect(layersOf(await stored(west).healpixTile(14, gx * 2, gy * 2 + 1)).roads).toBeUndefined();
  });
});
