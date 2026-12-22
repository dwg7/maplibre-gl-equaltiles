# Security policy

## Reporting a vulnerability

Do not open a public issue. Report it privately through GitHub:
<https://github.com/yuiseki/maplibre-gl-equaltiles/security/advisories/new>
("Report a vulnerability" on the Security tab).

Include what an attacker can do, how to reproduce it, and the commit you tested.

## What to expect

The project is maintained by volunteers, so these are aims, not guarantees:

- an answer within 7 days;
- a fix, or a plan with a date, within 30 days of confirming the problem;
- a published GitHub security advisory once a fix is on `main`, crediting you if you wish.

## Supported versions

Only `main`. There are no released versions to patch.

## What runs where

- The plugin runs in the browser, in the page that uses it, and in a Web Worker it starts. It
  provides no server.
- It fetches only the bundle URLs the page gives it, by HTTP range requests. It parses PMTiles,
  MLT, MVT and the elevation format of EqualTiles from those responses, so a malicious bundle is the
  main threat: reports of crashes, hangs or excessive memory caused by a crafted bundle are in
  scope.
- The demo site is static (GitHub Pages) and takes bundle URLs from its query string
  (`?bundle=` and others). It reads tiles only; it does not run code from the bundles.
- Dependencies are few (`pmtiles`, `pbf`, `@maplibre/mlt`, `@mapbox/vector-tile`, and
  `maplibre-gl` as a peer). Their updates are reviewed by hand.
