/** Moves features of one EqualTiles tile into the pixel space of one Web Mercator tile. */
import type { MvtFeature } from "./mvt.js";
import { projectTile, renderTile, toPoints, type SourceLayer, type Target } from "./projected.js";
import type { HpxCell } from "./vendor/healpix.js";
import type { Latitude } from "./latitude.js";

export type { SourceFeature, SourceLayer, Target } from "./projected.js";

/**
 * Reprojects one EqualTiles tile's layers into the target Mercator tile.
 * Returns features per layer name, in integer output coordinates, clipped to the tile plus buffer.
 * `lat` is the bundle's latitude (`latitudeOf(index)`); geodetic when left out.
 */
export function reprojectLayers(layers: SourceLayer[], order: number, cell: HpxCell, t: Target, lat?: Latitude): Map<string, MvtFeature[]> {
  const out = new Map<string, MvtFeature[]>();
  for (const [name, features] of renderTile(projectTile(layers, order, cell, undefined, lat), t)) out.set(name, toPoints(features));
  return out;
}
