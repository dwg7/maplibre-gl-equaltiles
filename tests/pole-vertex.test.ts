import { VectorTile } from "@mapbox/vector-tile";
import { encodeTile } from "@maplibre/mlt";
import { PbfReader } from "pbf";
import { describe, expect, it } from "vitest";
import { EqualTilesArchive } from "../src/archive.ts";
import { projectTile, projectedPart, type SourceLayer } from "../src/projected.ts";

// A pole is the corner of four tiles and has no longitude of its own. On the Mercator map it is a
// stretch of the top or bottom edge, between the longitudes at which a ring reaches and leaves it.
// Antarctica has such a vertex in all four tiles at the south pole, at every order.

const E = 4096;
type XY = [number, number];
const layerOf = (type: number, ...parts: XY[][]): SourceLayer[] => [{ name: "earth", extent: E, features: [{ type, parts: parts.map((r) => r.map(([x, y]) => ({ x, y }))), properties: {} }] }];
const tile: XY[] = [[0, 0], [E, 0], [E, E], [0, E]];
const rotate = <T>(a: T[], k: number): T[] => [...a.slice(k), ...a.slice(0, k)];
const area = (a: Float32Array): number => {
  let s = 0;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) s += a[j] * a[i + 1] - a[i] * a[j + 1];
  return s / 2;
};

describe("a vertex on a pole", () => {
  for (const face of [0, 1, 2, 3, 8, 9, 10, 11]) for (const order of [0, 2]) {
    const n = 2 ** order, corner = face < 4 ? n - 1 : 0, cell = { face, ix: corner, iy: corner };

    it(`keeps a full tile a quarter of the world wide (face ${face}, order ${order})`, () => {
      const areas: number[] = [];
      for (let k = 0; k < 4; k++) {
        const pt = projectTile(layerOf(2, rotate(tile, k)), order, cell);
        expect(pt.minX / n).toBeCloseTo(-1 / 8, 5);
        expect(pt.maxX / n).toBeCloseTo(1 / 8, 5);
        const part = projectedPart(pt.layers[0], 0);
        expect(part.length / 2).toBe(pt.vertices);
        areas.push(area(part));
      }
      // Whichever vertex the ring starts at, the shape is the same.
      for (const a of areas) expect(a).toBeCloseTo(areas[0], 4);
    });

    it(`reaches the pole at each neighbour's longitude (face ${face}, order ${order})`, () => {
      // From the pole along both tile edges, which are meridians 90 degrees apart.
      const p = face < 4 ? E : 0, q = face < 4 ? E - 100 : 100;
      for (const ring of [[[p, p], [q, p], [p, q]], [[p, p], [p, p], [q, p], [p, q]]] as XY[][]) {
        const pt = projectTile(layerOf(2, ring), order, cell);
        const a = projectedPart(pt.layers[0], 0);
        const atPole = Array.from({ length: a.length / 2 }, (_, i) => i).filter((i) => i < 2 * (ring.length - 2)).map((i) => a[2 * i] / n);
        expect(Math.min(...atPole)).toBeCloseTo(-1 / 8, 5);
        expect(Math.max(...atPole)).toBeCloseTo(1 / 8, 5);
      }
    });

    it(`draws a line to the pole along its meridian (face ${face}, order ${order})`, () => {
      const p = face < 4 ? E : 0, q = E - p;
      for (const line of [[[p, p], [p, q]], [[p, q], [p, p]]] as XY[][]) {
        const pt = projectTile(layerOf(1, line), order, cell);
        const a = projectedPart(pt.layers[0], 0);
        expect(a.length / 2).toBe(pt.vertices);
        const near = line[0][1] === p ? 0 : a.length - 2, next = near === 0 ? 2 : near - 2;
        expect(a[near]).toBeCloseTo(a[next], 5);
      }
    });
  }

  it("copes with a ring that is nothing but the pole", () => {
    const pt = projectTile(layerOf(2, [[E, E], [E, E], [E, E]]), 0, { face: 1, ix: 0, iy: 0 });
    expect([...projectedPart(pt.layers[0], 0)].every(Number.isFinite)).toBe(true);
  });

  it("fills every Mercator tile when every source tile is full", async () => {
    const full = encodeTile([{ name: "earth", extent: E, features: [{ geometry: { type: "Polygon", coordinates: [[...tile, tile[0]]] }, properties: {} }] }]);
    const archive = new EqualTilesArchive("https://example.test/full", {
      index: { minOrder: 0, maxOrder: 0, extent: E, layers: ["earth"], faces: Array.from({ length: 12 }, (_, f) => ({ face: f, file: `face${f}.pmtiles` })) },
      readTile: async () => full,
    });
    const empty: string[] = [];
    for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
      const layer = new VectorTile(new PbfReader(await archive.mercatorTile(4, x, y))).layers.earth;
      if (!layer) empty.push(`4/${x}/${y}`);
    }
    expect(empty).toEqual([]);
  });
});
