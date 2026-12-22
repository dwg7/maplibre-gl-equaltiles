# Governance

How maplibre-gl-equaltiles is owned, decided and released.

## Scope

maplibre-gl-equaltiles shows EqualTiles (equal-area HEALPix map tiles) in MapLibre GL JS. It reads
the published archives in the browser: no tile server and no preprocessing. The project covers the
plugin in `src/`, its tests, and the demo site in `example/`. It does not produce or host the tile
data; the bundles come from their own publishers (see [PRIVACY.md](PRIVACY.md)).

## Ownership

The repository is owned by its author, yuiseki, on a personal GitHub account
(<https://github.com/yuiseki/maplibre-gl-equaltiles>). The maintainers are listed in
[MAINTAINERS.md](MAINTAINERS.md).

## Roles

- Maintainers review and merge pull requests, publish the demo, and answer security reports.
- Contributors propose changes through issues and pull requests ([CONTRIBUTING.md](CONTRIBUTING.md)).

## Decisions

- Every change reaches `main` through a commit or pull request that passes CI (type check and
  tests on Node 22 and 24).
- A pull request from a contributor needs the approval of one maintainer.
- A change of license needs the agreement of everyone whose contributions it relicenses. The moves
  from MIT to CC0 1.0 in [#8](https://github.com/yuiseki/maplibre-gl-equaltiles/pull/8), and from
  CC0 1.0 to the Unlicense, followed this rule.
- Discussions and decisions happen in public, in GitHub issues and pull requests.

## Releases

There are no versioned releases. `main` is the release: every push to `main` runs the tests and
publishes the demo to GitHub Pages. The package is not published to npm.

## Planned transfer to dwg7

The author plans to transfer the repository to the [dwg7](https://github.com/dwg7) organisation
(Domain Working Group 7 of the UN Open GIS Initiative). The license names no copyright holder, because
dwg7 has no legal entity to name: it was changed to CC0 1.0 for this, and then to the Unlicense,
which also names none and is approved by the Open Source Initiative, as the Digital Public Goods
Standard requires for software ([docs/DPG.md](docs/DPG.md)).

Until the transfer happens, this document describes the personal repository. After the transfer:

- this document, [MAINTAINERS.md](MAINTAINERS.md) and `.github/CODEOWNERS` will name the dwg7
  maintainers;
- the demo and repository URLs in the README will change; GitHub redirects the old repository URL.
