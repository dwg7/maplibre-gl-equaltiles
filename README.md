# maplibre-gl-equaltiles

Show [EqualTiles](https://equaltiles.org) in [MapLibre GL JS](https://maplibre.org/).

Demo: <https://dwg7.unopengis.org/maplibre-gl-equaltiles/> (Mt Fuji in 3D:
[#12.2/35.345/138.735/-25/72](https://dwg7.unopengis.org/maplibre-gl-equaltiles/#12.2/35.345/138.735/-25/72);
the HEALPix projection itself: [healpix.html](https://dwg7.unopengis.org/maplibre-gl-equaltiles/healpix.html)).

EqualTiles cuts the globe with the HEALPix grid: every tile at a level has the same area, and the
tiles are packed into one PMTiles archive per HEALPix base face. MapLibre draws Web Mercator tiles.
This plugin sits between the two as a `maplibregl.addProtocol` handler: for each Web Mercator tile
MapLibre asks for, it reads the EqualTiles tiles that overlap it (HTTP range requests into the
PMTiles archives), decodes them (MLT), moves every vertex from HEALPix face coordinates to
longitude/latitude to Mercator, clips, and hands MapLibre an ordinary vector tile (MVT).
Your style works as with any vector source, in the `mercator` and `globe` projections.

No tile server and no preprocessing: it reads the published archives directly.

## Use

```sh
npm install maplibre-gl-equaltiles maplibre-gl
```

```js
import { addProtocol, Map } from "maplibre-gl";
import { Protocol } from "maplibre-gl-equaltiles";

const base = "https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm-mlt/resolve/main";
// The OSM base bundle keeps the "earth" (land) layer only down to HEALPix order 8.
const protocol = new Protocol({ layerMaxOrder: { earth: 8 } });
addProtocol("equaltiles", protocol.tile);

new Map({
  container: "map",
  style: {
    version: 8,
    projection: { type: "globe" },
    sources: {
      osm: { type: "vector", url: `equaltiles://${base}` },
    },
    layers: [
      { id: "ocean", type: "background", paint: { "background-color": "#a9cbe0" } },
      { id: "earth", type: "fill", source: "osm", "source-layer": "earth", paint: { "fill-color": "#f2efe6" } },
      { id: "roads", type: "line", source: "osm", "source-layer": "roads", paint: { "line-color": "#f6b26b" } },
    ],
  },
});
```

- `equaltiles://<bundle URL>` returns TileJSON made from the bundle's `index.json`
  (zoom range, attribution, layer names).
- `equaltiles://<bundle URL>/{z}/{x}/{y}` returns one Mercator vector tile.

The layers and properties are those of the bundle. For the OSM base bundle: `earth`, `landuse`,
`water` (polygons and waterway lines) and `roads` (`kind`, `is_tunnel`, `is_bridge`, ...).
See [`example/style.ts`](example/style.ts) for a full style.

## Or draw the HEALPix projection itself (maplibre-gl 6, experimental)

maplibre-gl 6 can use a custom planar CRS with `addProjection`, and then draws tiles cut in that
CRS without reprojecting them. In HEALPix face coordinates every base face is an axis-aligned
square, and the 12 faces form a diagonal strip (E_j at (j, -j), N_j at (j+1, -j), S_j at (j, -j-1)).
An 8 x 8 face square holds the strip, so every EqualTiles tile is a tile of one quad tree:
face f, order k, (ix, iy) is grid tile z = k + 3. `healpixCrs()` registers that plane; the
`healpix` handler serves the EqualTiles tiles as they are, only turning the y axis over (EqualTiles
y points up, MVT y points down).

```js
import { addProjection, addProtocol, Map } from "maplibre-gl";
import { bundleLatitude, healpixCrs, Protocol } from "maplibre-gl-equaltiles";

const bundle = "https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm-mlt/resolve/main";
// The plane is cut on the bundle's latitude (see "Authalic and geodetic latitude").
addProjection(healpixCrs("custom:healpix", await bundleLatitude(bundle)));
const protocol = new Protocol();
addProtocol("equaltiles-healpix", protocol.healpix);

new Map({
  container: "map",
  center: [139.767, 35.681], zoom: 10,
  bearing: 45, // face axes run north-east and north-west: turn so north is up
  style: {
    version: 8,
    projection: { type: "custom:healpix" },
    sources: {
      osm: { type: "vector", url: `equaltiles-healpix://${bundle}` },
      // earth stops at order 8 = grid zoom 11; MapLibre overzooms it from there
      earth: { type: "vector", tiles: [`equaltiles-healpix://${bundle}/{z}/{x}/{y}`], minzoom: 7, maxzoom: 11 },
    },
    layers: [/* as above, with source "earth" for the earth layer */],
  },
});
```

| | `equaltiles://` (reprojected) | `equaltiles-healpix://` (native) |
|---|---|---|
| Map projection | Web Mercator or globe | the HEALPix plane (equal-area, a strip of 12 squares with polar cuts) |
| Work per tile | HEALPix -> lon/lat -> Mercator, clip, encode | turn y over, encode |
| Other sources on the same map | any Mercator tiles | only sources cut in the same grid |
| MapLibre | 5 and 6 | 6 (`addProjection` is experimental) |

The native mode has the rest too, with the same options: elevation bundles give Terrarium tiles
of the grid (one EqualTiles elevation tile each, turned upside down, as a raster-dem source with
`tileSize` set to the bundle's tile width, 512), so hill shading and 3D terrain work in the HEALPix
plane; building bundles are drawn from `minZoom` on (a grid zoom here: tiles above order 12 merge
the order-12 tiles under them, as Mercator tiles do); bundles load in turn by `priority`, nearest
the screen centre first, and zoom-outs are prefetched. The example
([healpix.html](https://dwg7.unopengis.org/maplibre-gl-equaltiles/healpix.html)) draws buildings
from grid z13, the elevation bundle with 3D terrain, and links to the Mercator page with the same
view: a grid zoom is about the Mercator zoom plus log2(8 face widths / (equator × cos lat)), 0.68
in Tokyo, and north points 45° to the right of "up" in the equatorial zone (|lat| < 41.8°), where
meridians are straight in the plane; in the polar caps it turns away from 45° off each face's
middle meridian. Its compass follows that: the needle shows the bearing from true north at the
centre, and its button turns true north up (MapLibre's own control takes "up" in the plane for
north).

Shapes are not kept. HEALPix is equal-area, not conformal: in the equatorial zone it is a
cylindrical equal-area projection, so with north up a distance east-west is drawn
1 / ((3π/8) cos² lat) times as long as the same distance north-south. That is 1.29 in Tokyo (square
blocks look wide and low, measured on the page at 35.68° N), 1 at 22.9°, and 0.85 at the equator.
The tiles are drawn as they are, so the map cannot undo it.

## Options

`new Protocol(options)`:

| Option | Default | Meaning |
|---|---|---|
| `layerMaxOrder` | `{}` | Deepest HEALPix order that holds each layer. A bundle may stop storing a layer at some order and expect readers to take it from the parent tiles; deeper zooms then read that layer from the coarser tiles. If the bundle [skips](#bundles-that-skip-orders) that order, the next coarser order it holds is read. |
| `orderOffset` | `-0.5` | Shift the HEALPix order used for each zoom. The default rounds down, as the HEALPix page does; `0` rounds to the nearest (on half the zooms one order finer, 4x the tiles), `+1` reads tiles twice as fine again. Fractional values are supported. The example takes `?orderoffset=`. |
| `overview` | `{ minZoom: 0 }` | Zooms below the bundle's own range (Mercator z < minOrder + 2, HEALPix grid z < minOrder + 3) are built from the coarsest order by merging many tiles. `layers` keeps only those layers there (for the OSM base bundle, `["earth"]` keeps the world view light). `false` leaves those zooms empty, except Mercator z = minOrder + 1, drawn straight from the coarsest tiles. Bundles that start finer than order 6 (the building bundles start at 12) never get an overview. |
| `wholeFeatures` | `false` | The bundle keeps each feature whole in the tile that holds its centroid, so features reach into neighbouring tiles. Each output tile then also reads the neighbours and clips what reaches in. Set it for the building bundles. |
| `layerMinOrder` | `{}` | Shallowest order that holds each layer. Coarser zooms read the layer from that order, merged, keeping polygons of at least `floorMinArea` square pixels (default 36), and skip it past `floorMaxTiles` tiles (default 64). If the bundle [skips](#bundles-that-skip-orders) that order, the next finer order it holds is read. |
| `minZoom` | unset | Draw a bundle without an overview from this Mercator zoom on, below its own range too (for the building bundles, `12` instead of 13). Those zooms read the coarsest order, at most `floorMaxTiles` tiles, and keep polygons of at least `floorMinArea` square pixels, unmerged. |
| `priority` | `0` | Order among bundles (set it per bundle in `bundles`): a bundle's tiles start only when no bundle with a smaller number has tiles waiting or downloading. See "Loading bundles in turn". |
| `center` | unset | The screen centre, `() => map.getCenter().toArray()`: waiting tiles then start nearest the centre first, by distance on the ground across zooms. |
| `parallelTiles` | `8` with `center`, else no limit | Tiles of one bundle downloading at once; the rest wait, nearest the centre first. |
| `demWorkers` | `1` | Workers of their own for elevation bundles, beside `workers` (`0`: they share them). |
| `prefetch` | `{ minZoom: 4, parallel: 16, idleMs: 500 }` | See "Prefetching for zoom-outs". `false` turns it off. |
| `cacheTileBytes` | `67108864` | Bytes of finished Mercator tiles kept. |
| `bundles` | `{}` | Options for one bundle, by its URL, over the options above: `{ "https://…/osm-world-buildings": { wholeFeatures: true } }`. |
| `simplify` | `1` | Douglas–Peucker tolerance in output units (extent 4096). Rings smaller than its square are dropped. |
| `stitchFeatures` | `false` | Join unambiguous lines and polygon shells with identical properties and feature IDs before encoding each Mercator tile. See Limits. |
| `maxSourceTiles` | `32` | Inside the bundle's range: if one Mercator tile would need more EqualTiles tiles than this, return an empty tile. |
| `maxRequests` | `16` | HTTP range requests in flight per archive. |
| `cacheVertices` | `8000000` | Vertices kept in the cache of projected tiles (8 bytes each). |
| `cacheSize` | `256` | Decoded EqualTiles tiles kept in memory, shared by neighbouring Mercator tiles. |
| `buffer` | `64` | Clip buffer around each Mercator tile, in tile units (extent 4096). |
| `dem` | `{ tileSize: 512, cacheTiles: 64, cacheOutput: 32 }` | Elevation bundles: width of the Terrarium tiles made, decoded DEM tiles kept (about 1.3 MB each), finished tiles kept. |
| `scheme` | `"equaltiles"` | The protocol name used in URLs. |
| `workers` | `1` | Web Workers that fetch, decode, reproject and encode. `0` does the work on the calling thread (the default in Node). Neighbouring tiles go to the same worker so they share its cache. |
| `createWorker` | bundled | Makes one worker. The package ships its worker inlined (a Blob URL); pass your own if a Content Security Policy forbids that. |

## Parks and place names

Green areas (`landuse`: park, grass, forest, ...) are in the OSM base bundle at orders 6 to 10
only, so give it `layerMaxOrder: { landuse: 10 }` (finer zooms read order 10) and
`layerMinOrder: { landuse: 6 }` (coarser zooms read order 6, keeping large green areas only).
Place names (`places`, with `name`, `name:en`, `population`) are a bundle of their own, in the
`places/` folder of the base bundle:

```ts
const base = "https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm-mlt/resolve/main";
const places = `${base}/places`;
const protocol = new Protocol({
  bundles: { [base]: { layerMaxOrder: { earth: 8, landuse: 10 }, layerMinOrder: { landuse: 6 } } },
});
```

In native mode, read `landuse` from a source with `maxzoom: 13` instead (grid zoom = order + 3).
The examples draw place names unless `?places=none`.

## Buildings

The EqualTiles building bundles hold one layer, `buildings`, with `height` and `min_height` in
metres where known. They have only order 12, so they start at Mercator z13 (HEALPix grid z15).

The OpenStreetMap buildings are `https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm/resolve/main` (MLT).

MLT and MVT tiles are both read (the format is told from the bytes), and `index.json` is read also
when it is stored gzip-compressed. Each building is stored whole in the tile holding its centroid, so
set `wholeFeatures` for these bundles:

```ts
const buildings = "https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm/resolve/main";
const protocol = new Protocol({ bundles: { [buildings]: { wholeFeatures: true } } });
// style: { type: "vector", url: `equaltiles://${buildings}` } and a fill-extrusion layer on "buildings"
```

To draw them at z12 too, add `minZoom: 12` and `floorMinArea: 0` for the bundle:
`{ wholeFeatures: true, minZoom: 12, floorMinArea: 0 }`. MapLibre mixes z12 and z13 tiles in one
view (with 3D terrain, and when the map is tilted), so the z12 tiles should hold the same buildings
as the z13 ones: with a larger `floorMinArea` (4 square pixels is about 1000 m² in Tokyo) the z12
tiles show only large buildings, and the houses vanish in a band that moves as the map is dragged.
The bundles have no coarser tiles, so z12 downloads the order-12 tiles in full either way: a z12.4
view of central Tokyo tilted 55° read about 23 MB (2.2 MB when buildings started at z13; measured
with the earlier MVT buildings bundle). Further
away in a tilted view, MapLibre draws z10 tiles and coarser, and there are no buildings there.

The example takes `?buildings=osm` (default), a bundle URL, or `?buildings=none`,
draws buildings from z12 (`?bldminzoom=13` to start at z13, `?bldarea=` for an area threshold at z12).

## Elevation (hill shading and 3D terrain)

An elevation bundle (`"kind": "raster-dem"` in its `index.json`), such as
`https://huggingface.co/datasets/KenjiYoshida/equaltiles-dem/resolve/main`, is answered with Web Mercator Terrarium PNG tiles, so it
works as a `raster-dem` source for `hillshade` layers and for `terrain`:

```ts
const dem = "equaltiles://https://huggingface.co/datasets/KenjiYoshida/equaltiles-dem/resolve/main";
// sources:
//   dem:           { type: "raster-dem", url: dem, tileSize: 512, encoding: "terrarium" }
//   "dem-terrain": { type: "raster-dem", url: dem, tileSize: 512, encoding: "terrarium" }
// layer:   { id: "hillshade", type: "hillshade", source: "dem" }
// terrain: { source: "dem-terrain", exaggeration: 1 }
```

Two sources for the same bundle, as MapLibre recommends for hill shading plus terrain, cost no
extra work: the plugin builds each tile once.

The format (`hpxd`, upstream
[HPXD.md](https://github.com/kenjiyoshidahome2026-bit/equaltiles/blob/main/HPXD.md)) stores a tile as
its difference from a coarser tile. All four versions are read, and a bundle may mix them:

| version | height step | predicted from | residuals |
|---|---|---|---|
| 1, 2 | 1 m or 1/`div` m | the parent | varints |
| 3 | 2^e m | the tile `orderStep` orders up | varints |
| 4 | 2^e m | the tile `orderStep` orders up | range coder |

A bundle holds every order up to `rootOrder`, then every `orderStep`-th one. So a tile is decoded
from `rootOrder` down; the plugin asks for a tile and all its ancestors at once, then decodes
top-down and keeps the decoded tiles. Each Mercator tile reads the order whose pixels are about as
fine as its own (`demOrderFor`): by default the one just coarser, with pixels up to twice as wide as
the screen's (`dem: { orderOffset: -1 }`; `0` takes the one just finer, about 4x the data). Where
that order is missing or not held, the nearest coarser held tile is stretched. The example takes
`?demorderoffset=`.

In version 4, decoding one 512 px tile of
`https://huggingface.co/datasets/KenjiYoshida/equaltiles-dem/resolve/main` took 22 to 66 ms in
Node on a desktop PC (three tiles over Japan).

Details of versions 1 and 2, checked against live data:

- The 2x stretch aligns pixel centres (child pixel c of a quadrant sits at parent pixel
  W/2·(c&1) + c/2 − 0.25). The other reading gives a stair pattern and puts the top of Mt Fuji
  at 3583 m instead of 3771 m.
- A parent pixel without a value makes the prediction 0 (coastal pixels then decode to
  about 0 m).
- The earlier `https://tiles.equaltiles.org/dem-world` has a Norder 10 over Japan (from GSI DEM10B) in version 2: the header has one more
  byte, `div` (4), and heights are in steps of (2·tol + 1) / div metres, with the prediction
  rounded to 1/div. The top of Mt Fuji then decodes to 3773 m.

The example draws hill shading and 3D terrain unless `?dem=none`; `?terrain=0` starts with the
terrain off (the terrain button toggles it). Try `#12.2/35.345/138.735/-25/72` for Mt Fuji. Native
mode draws elevation too: `equaltiles-healpix://` serves each EqualTiles elevation tile as one grid
tile (Mt Fuji there: `healpix.html#12.87/35.345/138.735/20/72`).

## Authalic and geodetic latitude

The EqualTiles SPEC (section 2) takes z = sin(ξ), with ξ the authalic latitude on WGS84 (or
GRS80), for bundles made since 2026-12-20, so that every cell has the same area on the ellipsoid.
Older bundles take z = sin(geodetic latitude). The two differ by up to 0.128° (14 km; 0.12° in
Tokyo). Each bundle's `index.json` says which (`"lat": "authalic"`, missing means geodetic;
`"ellipsoid": "GRS80"`, missing means WGS84).

The SPEC says geodetic tiles are not EqualTiles and must not be shown, so the plugin refuses a
bundle whose `index.json` is geodetic, and one whose `kind` it does not know (it reads vector
bundles, which have no `kind`, and `"raster-dem"`). For bundles you keep from before 2026-12-20,
such as those on `tiles.equaltiles.org`, set `allowGeodetic: true`, for all bundles or per bundle:

```ts
new Protocol({ bundles: { "https://tiles.equaltiles.org/osm-world-base-mlt": { allowGeodetic: true } } });
```

An `index` passed in the options of `EqualTilesArchive` is used as it is.

For the bundles it reads, the plugin takes each one's latitude:

- Mercator mode converts every bundle on its own latitude: vertices (`faceToMercator`), the tiles a
  Mercator tile covers (`coverBounds`) and elevation pixels. Bundles of both kinds line up.
- Native mode draws one plane, so `healpixCrs(name, latitude)` takes one latitude: pass
  `await bundleLatitude(url)` of your bundles. A bundle on the other one is drawn up to 14 km off;
  the example page names such bundles in the console.
- An `index.json` with any other `lat` or `ellipsoid` value is refused: its tiles fail with an
  error instead of being drawn in the wrong place.

The conversions (`latitudeOf`, `authalicLat`, `geodeticLat`, `authalicZ`, `geodeticSin`) are
exported. They follow Snyder (1987, eq. 3-11 and 3-12) and go around the vendored HEALPix code,
which takes z = sin(latitude): it is handed the authalic latitude. On geodetic bundles nothing changes.

## How a zoom picks a HEALPix order

A HEALPix tile of order k is about sqrt(π/3)/2^k Earth radii wide; a Mercator tile of zoom z is
2π·cos(lat)/2^z wide. The plugin picks the k that makes them the same size, about z − 2.6 at the
equator, rounded down (`orderOffset`), clamped to the bundle's `minOrder`..`maxOrder`. The tiles that overlap a Mercator tile
are found by walking HEALPix neighbours from the tile under its centre (usually 4 to 14 tiles).

### Bundles that skip orders

Some vector bundles do not hold every order. Their `index.json` has `levels: { "step": N }`, and they
hold only `minOrder`, `minOrder + N`, `minOrder + 2N`, ... up to `maxOrder`. The SPEC does not describe
`levels` yet: the plugin follows the published catalogs, such as
`https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm-mlt/resolve/main` (step 2, orders 0, 2, ... 12).

When the bundle does not hold the order that fits the zoom, the plugin reads the finest order it holds
that is coarser. The map is then drawn with less detail at those zooms, not left empty. In native mode,
the plugin cuts the grid tile out of that coarser tile and enlarges it. No option is needed. A `step`
that is not a positive integer is ignored.

### Changing the offset later

To override the order offset for one bundle after construction, use
`protocol.setOrderOffset(bundleUrl, offset)`. Pass the bundle URL without the `equaltiles://`
prefix, and omit the offset to restore the constructor setting. Already queued requests retain
their original offset. The override applies to reprojected vector tiles.

Reload the MapLibre source so it requests tiles again. For example, with a vector source using
the bundle URL from the first example:

```js
const bundle = "https://huggingface.co/datasets/KenjiYoshida/equaltiles-osm-mlt/resolve/main";
protocol.setOrderOffset(bundle, -0.75);
map.getSource("osm").setUrl(`equaltiles://${bundle}`);
```

## Concentration

Web maps usually select tile detail from the display zoom. EqualTiles lets you vary the source
order at the same display zoom. This keeps the map scale fixed while changing how much detail
the reader sees and how many source cells the map loads. We call this choice **concentration**.
Start with a default that fits your map and let readers adjust it when they need more or less
detail.

Add a shift `s` to your normal `orderOffset`. If the style expects certain layers to appear at
specific zooms, evaluate it at `Z + s` too. A layer whose style and data both start at zoom 15
has zero headroom. A shift of `-1` delays the data to zoom 16, so moving the layer's
`minzoom` to 16 keeps their original headroom. Rounding to integer orders, bundle limits, and
the latitude used for each tile can still affect exactly when data appears.

```js
import { shiftStyleZoom } from "maplibre-gl-equaltiles";

const s = -1;
protocol.setOrderOffset(bundle, -0.5 + s);
map.setStyle(shiftStyleZoom(originalStyle, s), { diff: false });
```

Here a full style reload asks for new tiles as it applies the shifted style. The helper copies
the input, shifts layer zoom limits and zoom stops in filters, paint, and layout, and preserves
source settings. It handles zoom-driven `interpolate`, `step`, and legacy zoom functions.
Keep the original style for subsequent shifts.

Order selection already accounts for latitude. If your app adds a latitude term to the style
shift, pass `{ sizeShift: s }` to use the reader's shift alone for properties such as
`line-width`, `text-size`, and `circle-radius`. This keeps the latitude term on content
availability while leaving display sizes under the reader's control.

The Mercator demo's **Concentration** slider adds a shift to the initial `?orderoffset=`
(or to the library default when the parameter is absent). At slider zero, the demo starts
with its usual tiles and style.

## Loading bundles in turn, nearest the centre first

By default every bundle loads at once, and they share the network and the worker, so the base map
appears no sooner than the buildings or the elevation, and coarse tiles far away (cheap to build)
are often done before the ones in the middle of the screen. Two options change that:

- `priority` per bundle: a bundle's tiles start only when no bundle with a smaller number has
  tiles waiting or downloading. A tile stops holding the next bundles back once its data is in,
  while it is still being built (elevation tiles: once built). The example uses base map 0, place
  names 1, buildings 2, elevation 3 (`?order=0` loads them all at once).
- `center` and `parallelTiles`: at most `parallelTiles` tiles of a bundle download at once, the
  others wait in order of their distance on the ground from the screen centre, across zooms (a
  tilted view asks for near z13 tiles and far z6 tiles together). The example passes the map's
  centre and takes `?parallel=<n>`.

```ts
new Protocol({
  center: () => map.getCenter().toArray(),
  bundles: { [places]: { priority: 1 }, [buildings]: { priority: 2 }, [dem]: { priority: 3 } },
});
```

Elevation tiles are built in a worker of their own (`demWorkers`), so they do not wait behind map
tiles for the CPU.

Measured on a first load of a tilted 3D view of Mt Fuji (headless Chromium, 4 CPUs): the elevation
tile in the middle of the screen is done at 3.9 s with 8 tiles at once (5.3 s with no limit, 12 s
before the elevation worker and the centre order), while far tiles come last; the base map tiles
near the centre at 1.6-3.0 s and the far z6 one last. With 4 at once the elevation took 13 s.
Everything together takes longer than with no order at all; the point is what is in the middle.

## Prefetching for zoom-outs

EqualTiles keep coarse data only in coarse tiles. A zoom-out therefore needs large low-zoom tiles
that nothing has asked for yet, and MapLibre aborts the tiles of every zoom it passes through.
Half a second after the map last asked for a tile, the protocol builds the ancestors of the tiles
drawn, and their neighbours, down to z4 (`prefetch`), and keeps finished tiles (`cacheTileBytes`).
The example also draws land from a `maxzoom: 6` source under the map up to z11, so a zoom-out never
shows bare ocean. `scripts/bench-zoom.ts` measures zooming against Mercator styles.

## How tiles are fetched

Requests that arrive together are looked up in the PMTiles directories, sorted by their place in
the file, and joined into one HTTP range request where they lie close together. A clustered
PMTiles archive stores tiles in Hilbert order, so all order-4 tiles of a face, or the handful of
tiles under one Mercator tile, are usually one request. A world view (z1) takes about 36 requests.

Each EqualTiles tile is moved into Mercator once (HEALPix -> lon/lat -> Mercator, kept as Float32
relative to the tile) and then only scaled and clipped for every Mercator tile and zoom that uses it.

## The `healpix` layer (native mode)

Tiles served by the `healpix` handler carry one extra layer, `healpix`: the part of the tile that
lies on a base face, one polygon per face (property `face`). The plane outside the 12 faces is not
the Earth; fill this layer for the ocean, and keep the background for "outside".

## Limits

- MapLibre calls protocol handlers on the main thread; the handler only forwards the request to
  a worker, so the main thread stays free while tiles are built.
- Polygons are cut at EqualTiles tile edges. By default those cuts stay in the output and can show
  as outlines. Set `stitchFeatures: true` for a bundle to remove exactly matching cuts within each
  Mercator tile. A reversed edge shared by two matching single shells is removed only when the
  result is one ring with the same integer area. Lines with matching properties and IDs join at
  exact endpoints of degree two, keeping the direction of their fragments when those agree.
  Features without IDs are never joined, and features whose ID appears once in a layer are skipped
  at almost no cost. The earlier OSM bundles of tiles.equaltiles.org carry no feature IDs, so the
  option changes nothing for them. Holes, ambiguous junctions, and unmatched cuts stay in the output.
- Overview zooms read every tile of the bundle's coarsest order in view (with `overview.layers`,
  unused layers are still downloaded, then dropped).
- Elevation bundles are read (see above), raster image bundles not yet.
- Elevation tiles are sampled within one HEALPix face; across face edges the nearest edge pixel is
  used, which can leave a faint seam in hill shading there.
- In a tilted view MapLibre draws the far part from coarser tiles (Mercator z12 jumps to z10, grid
  zoom likewise). Building bundles have no coarse tiles, so buildings stop there.

## Develop

```sh
npm install
npm test             # unit tests (vitest)
npm run dev          # example at http://127.0.0.1:5180/
npm run build        # build/ (ES module, UMD, types)
npm run build:example  # dist-example/, the demo site
```

Every push to `main` runs the tests and publishes `dist-example/` to GitHub Pages
(`.github/workflows/pages.yml`).

`src/vendor/healpix.ts` is the HEALPix index math from the
[EqualTiles repository](https://github.com/kenjiyoshidahome2026-bit/equaltiles) (MIT).

## Project documents

- [GOVERNANCE.md](GOVERNANCE.md): ownership by dwg7, decisions, and releases
- [MAINTAINERS.md](MAINTAINERS.md)
- [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md): report vulnerabilities privately
- [SUPPORT.md](SUPPORT.md)
- [PRIVACY.md](PRIVACY.md): what the plugin and the demo fetch, and what they do not collect
- [DO_NO_HARM.md](DO_NO_HARM.md)
- [docs/DPG.md](docs/DPG.md): self-assessment against the Digital Public Goods Standard

## License

The Unlicense ([`LICENSE`](LICENSE)), except the vendored files below. `src/vendor/healpix.ts` and `tests/fixtures/healpix-healpy.json` come
from EqualTiles, MIT, Copyright (c) 2026 Kenji Yoshida ([`src/vendor/LICENSE`](src/vendor/LICENSE)). Data shown with this plugin keeps the license of its source; the OSM bundles are
© OpenStreetMap contributors, ODbL.
