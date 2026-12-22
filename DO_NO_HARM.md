# Do no harm

maplibre-gl-equaltiles draws map tiles that someone else has published. It adds no data, but it
makes published data easier to see, so the harms below are mostly harms of the data a site chooses
to show.

## Possible harms

- Showing the location of people at risk, such as shelters, clinics or camps, to people who would
  harm them.
- Showing military, critical infrastructure or other sensitive sites in detail.
- Re-identifying people from detailed points or attributes, such as building-level data joined with
  other sources.
- Disputed borders and place names shown as if they were settled.

## How the project limits them

- The plugin collects no data about users ([PRIVACY.md](PRIVACY.md)).
- It reads only what the page asks for; it cannot reach data that the publisher did not publish.
- The site's style decides which layers appear and from which zoom (`minzoom`, `filter`), and the
  `overview.layers` option drops layers at overview zooms (see the [README](README.md)).
- The demo uses only open data with its attribution shown.

## What we ask of sites using the plugin

- Review a bundle before showing it to the public, especially in a humanitarian or conflict
  setting. Remove sensitive layers or attributes at the source, not only in the style: a hidden
  layer can still be downloaded.
- Follow the license and attribution of each bundle.
- Follow the humanitarian data principles that apply to your work, such as the IASC Operational
  Guidance on Data Responsibility in Humanitarian Action.

## Content, harassment and safety in the project

- The project hosts no user content beyond GitHub issues and pull requests, which are moderated
  under the [Code of Conduct](CODE_OF_CONDUCT.md).
- Harassment can be reported privately as described there; illegal content can also be reported
  to GitHub.
- Security problems go to [SECURITY.md](SECURITY.md).

## Reporting a concern

If a use of this project, or data shown in the demo, causes or risks harm, tell the maintainers
privately (see [MAINTAINERS.md](MAINTAINERS.md)) or open an issue.
