import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PMTiles, type Source } from "pmtiles";
import { DemArchive } from "../src/dem.js";
import { authalicLat, latitudeOf } from "../src/latitude.js";
import { lonLatToXYF } from "../src/vendor/healpix.js";

const file = (name: string) => readFileSync(new URL(`./fixtures/dem-upstream/${name}`, import.meta.url));
const index = JSON.parse(file("index.json").toString());
const expected = JSON.parse(file("expected.json").toString()) as {
  face: number;
  probes: { lon: number; lat: number; order: number; from: number; pixel: number | null }[];
};
const archive = file(`face${expected.face}.pmtiles`);
const source: Source = {
  getKey: () => "fixture",
  getBytes: async (offset, length) => ({ data: new Uint8Array(archive.subarray(offset, offset + length)).buffer }),
};

function open(reads: number[] = []) {
  const pm = new PMTiles(source);
  return new DemArchive(async (face, order, ix, iy) => {
    reads.push(order);
    if (face !== expected.face) return undefined;
    const t = await pm.getZxy(order, ix, iy);
    return t ? new Uint8Array(t.data) : undefined;
  }, Promise.resolve(index));
}

/** The height the archive holds for a point at `order`, or the nearest coarser order it has. */
async function heightAt(dem: DemArchive, lon: number, lat: number, order: number) {
  const f = lonLatToXYF(lon, authalicLat(lat, latitudeOf(index)));
  for (let k = order; k >= 0; k--) {
    const n = 2 ** k, ix = Math.min(n - 1, Math.floor(f.x * n)), iy = Math.min(n - 1, Math.floor(f.y * n));
    const g = await dem.grid(f.face, k, ix, iy);
    if (!g) continue;
    const col = Math.min(g.width - 1, Math.floor((f.x * n - ix) * g.width));
    const row = Math.min(g.width - 1, Math.floor((f.y * n - iy) * g.width));
    const i = row * g.width + col;
    return { from: k, pixel: g.valid && !g.valid[i] ? null : g.fill[i] };
  }
  return { from: -1, pixel: null };
}

describe("hpxd versions 3 and 4, orderStep", () => {
  it("decodes the upstream fixture to the answers of the upstream reader", async () => {
    const dem = open();
    for (const p of expected.probes) {
      expect(await heightAt(dem, p.lon, p.lat, p.order), `${p.lon} ${p.lat} order ${p.order}`).toEqual({ from: p.from, pixel: p.pixel });
    }
  });

  it("reads only the orders the bundle holds", async () => {
    const reads: number[] = [];
    const p = expected.probes[0];
    await heightAt(open(reads), p.lon, p.lat, 5);
    expect([...new Set(reads)].sort()).toEqual([1, 3, 5]); // rootOrder 1, orderStep 2
  });
});
