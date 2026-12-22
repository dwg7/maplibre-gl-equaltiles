# Digital Public Goods Standard: self-assessment

This file maps maplibre-gl-equaltiles to the nine indicators of the
[Digital Public Goods Standard](https://digitalpublicgoods.net/standard/), with the files that back
each answer.

Status: the project has not been nominated to the DPG registry yet. It lives in a personal
repository and is planned to move to the dwg7 organisation of the UN Open GIS Initiative
([GOVERNANCE.md](../GOVERNANCE.md)). It is a library and a demo site; it is not published to npm.

## 1. Relevance to the Sustainable Development Goals

EqualTiles divides the globe into HEALPix cells of equal area at each level. Counting, comparing and
aggregating on such cells needs no correction for map projection, which matters for land, risk and
population statistics. This plugin lets those tiles be shown in MapLibre GL JS, the open-source web
map library, with no tile server: a set of static files on any web host, or on a local network
offline, is enough. That fits field conditions with low bandwidth and little computing.

The project's own reading of the goals it serves:

- SDG 11 (sustainable cities and communities): base maps, buildings and elevation for planning and
  disaster risk reduction (targets 11.3 and 11.b).
- SDG 13 (climate action) and SDG 15 (life on land): land cover and elevation on an equal-area grid
  (targets 13.1 and 15.1).
- SDG 17 (partnerships): open data made easier to use and share (target 17.18).

## 2. Use of approved open licenses

The code is dedicated to the public domain under CC0 1.0 Universal ([LICENSE](../LICENSE)).

Open gap: for software, the DPG Standard accepts only licenses approved by the Open Source
Initiative, and CC0 is not one of them. The
[DPGA license list](https://github.com/DPGAlliance/publicgoods-candidates/blob/main/help-center/licenses.md)
has CC0 under content and data, not under software. Its software list does include public-domain
style licenses, such as the Unlicense, 0BSD and MIT-0. This indicator is not met until the license
question is settled.

The vendored HEALPix code from EqualTiles is MIT
([src/vendor/LICENSE](../src/vendor/LICENSE)). All runtime dependencies are open source: `pmtiles`,
`pbf`, `@mapbox/vector-tile` and `maplibre-gl` (BSD-3-Clause), `@maplibre/mlt` (MIT OR Apache-2.0).

## 3. Clear ownership

The owner and maintainers are named in [GOVERNANCE.md](../GOVERNANCE.md) and
[MAINTAINERS.md](../MAINTAINERS.md), with the planned transfer to dwg7.

## 4. Platform independence

The plugin runs in any modern browser with MapLibre GL JS 5 or 6, and in Node for tests. It reads
open formats (PMTiles, MLT, MVT) and needs no proprietary service: the bundle URLs can point to any
static web server that answers HTTP range requests. Every dependency is open source (indicator 2).

## 5. Documentation

- [README.md](../README.md): what the plugin does, usage, every option, limits, and how to develop.
- [CONTRIBUTING.md](../CONTRIBUTING.md), [SUPPORT.md](../SUPPORT.md), [SECURITY.md](../SECURITY.md).
- The live demo: <https://yuiseki.github.io/maplibre-gl-equaltiles/>.

## 6. Mechanism for extracting data and content

The project stores no data. The bundles it reads are open PMTiles archives that any PMTiles tool
can download and read, and what the plugin produces are ordinary Mapbox Vector Tiles and Terrarium
elevation PNGs, in open formats. Nothing is locked into this plugin.

## 7. Adherence to privacy and applicable laws

The plugin collects no personal data, sets no cookies and sends no telemetry; the demo has no
analytics and lists every host it loads from ([PRIVACY.md](../PRIVACY.md)). The attribution of each
bundle is shown on the map, as the data licenses (such as the ODbL of OpenStreetMap) require.

## 8. Adherence to standards and best practices

- Formats and specifications: HEALPix (Górski et al., 2005), PMTiles v3, MapLibre Tile (MLT),
  Mapbox Vector Tile 2.1, TileJSON 3.0.0, Terrarium elevation encoding, and the authalic latitude of
  the WGS84 and GRS80 ellipsoids (Snyder, 1987).
- Practice: tests run in CI on Node 22 and 24 for every push and pull request
  (`.github/workflows/ci.yml`); [tests/project-docs.test.ts](../tests/project-docs.test.ts) checks that
  these documents exist and have no unfilled placeholders; contributions go through review
  ([CONTRIBUTING.md](../CONTRIBUTING.md)); the [Code of Conduct](../CODE_OF_CONDUCT.md) is the
  Contributor Covenant 2.1.

## 9. Do no harm by design

See [DO_NO_HARM.md](../DO_NO_HARM.md).

- 9A, data privacy and security: no personal data is collected ([PRIVACY.md](../PRIVACY.md));
  vulnerabilities are reported privately ([SECURITY.md](../SECURITY.md)).
- 9B, inappropriate and illegal content: the project hosts no user content beyond GitHub issues and
  pull requests, moderated under the [Code of Conduct](../CODE_OF_CONDUCT.md); sites that show
  sensitive data are asked to review it first ([DO_NO_HARM.md](../DO_NO_HARM.md)).
- 9C, protection from harassment: private reporting and enforcement under the
  [Code of Conduct](../CODE_OF_CONDUCT.md).
