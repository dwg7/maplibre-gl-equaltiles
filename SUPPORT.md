# Support

## Getting help

- Questions, bugs and feature requests: [GitHub issues](https://github.com/yuiseki/maplibre-gl-equaltiles/issues).
- Vulnerabilities: [SECURITY.md](SECURITY.md).
- How to use the plugin, its options and limits: the [README](README.md).

Support is given on a best-effort basis by volunteers, with no guaranteed response time.

## In scope

- Drawing EqualTiles bundles with this plugin in MapLibre GL JS 5 and 6.
- The demo site and its URL parameters.
- Documentation errors.

## Out of scope

- The content or availability of the tile bundles: ask their publishers (see
  [PRIVACY.md](PRIVACY.md) for the bundles the demo uses).
- The EqualTiles format itself: <https://github.com/kenjiyoshidahome2026-bit/equaltiles>.
- MapLibre GL JS bugs that also happen without this plugin: <https://github.com/maplibre/maplibre-gl-js>.

## For field use

The plugin reads bundles over HTTP range requests and needs no tile server, so a bundle copied to
any static web server that answers range requests works offline on a local network. Check a copy in the demo
(`?bundle=` followed by the URL of the copy) before taking it to the field.
