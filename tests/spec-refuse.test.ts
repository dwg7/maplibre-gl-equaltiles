import { afterEach, describe, expect, it, vi } from "vitest";
import { EqualTilesArchive } from "../src/index.js";

const catalog = { minOrder: 0, maxOrder: 4, lat: "authalic", faces: [] };
const serve = (index: object) => vi.stubGlobal("fetch", async () => new Response(JSON.stringify(index)));
const load = (options = {}) => new EqualTilesArchive("https://example.test/b", options).index();

afterEach(() => vi.unstubAllGlobals());

describe("bundles the SPEC says not to show", () => {
  it("reads an authalic bundle", async () => {
    serve(catalog);
    await expect(load()).resolves.toMatchObject({ lat: "authalic" });
  });

  it.each([undefined, "geodetic"])("refuses an index.json whose lat is %s", async (lat) => {
    serve({ ...catalog, lat });
    await expect(load()).rejects.toThrow(/allowGeodetic/);
  });

  it("reads a geodetic bundle with allowGeodetic, also set for that bundle only", async () => {
    serve({ ...catalog, lat: undefined });
    await expect(load({ allowGeodetic: true })).resolves.toBeDefined();
    await expect(load({ bundles: { "https://example.test/b": { allowGeodetic: true } } })).resolves.toBeDefined();
  });

  it("takes an index passed in the options as it is", async () => {
    await expect(load({ index: { ...catalog, lat: undefined } })).resolves.toBeDefined();
  });

  it.each(["raster", "surfels", "something-new"])("skips a bundle of kind %s", async (kind) => {
    serve({ ...catalog, kind });
    await expect(load()).rejects.toThrow(/kind/);
  });

  it("reads an elevation bundle", async () => {
    serve({ ...catalog, kind: "raster-dem" });
    await expect(load()).resolves.toMatchObject({ kind: "raster-dem" });
  });
});
