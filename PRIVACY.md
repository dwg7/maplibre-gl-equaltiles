# Privacy

## The plugin

- It collects no personal data and sends no telemetry or analytics.
- It stores nothing in cookies, `localStorage` or IndexedDB. Downloaded tiles are kept in memory
  only, and only while the page is open.
- It makes network requests only to the bundle URLs the page gives it. Like any web request, each
  one shows the user's IP address and browser to that server, under that server's own policy.

A site that uses the plugin decides which bundles to load, and is responsible for telling its users
about them.

## The demo site

The demo (<https://dwg7.unopengis.org/maplibre-gl-equaltiles/>) is served by GitHub Pages and has no
analytics. By default it loads from these hosts:

| Host | What |
| --- | --- |
| `tiles.equaltiles.org` | OSM base map, parks and places, buildings, elevation (EqualTiles) |
| `huggingface.co` | Overture buildings (EqualTiles, Hugging Face datasets) |
| `z.yuiseki.net` | Daylight land cover below z6 |
| `demotiles.maplibre.org` | Label fonts |

URL parameters such as `?bundle=` can point it at other hosts. The map position is kept in the URL
hash only.

## Data shown

The bundles hold open map data (OpenStreetMap, Overture Maps, Daylight, elevation models). Each
bundle keeps the license of its source, and the plugin passes the `attribution` of each bundle's
`index.json` to MapLibre, which shows it on the map. The plugin does not change what the data
contains; see [DO_NO_HARM.md](DO_NO_HARM.md) for publishing sensitive data.

## Applicable law

The plugin processes no personal data of its own. A site that loads bundles with personal data in
them is responsible for complying with the laws that apply to it, such as the GDPR.

## Contact

Privacy questions go to the maintainers listed in [MAINTAINERS.md](MAINTAINERS.md).
