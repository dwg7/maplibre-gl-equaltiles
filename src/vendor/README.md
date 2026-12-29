# Vendored code

`hpxd.ts` is copied unchanged from EqualTiles
(<https://github.com/kenjiyoshidahome2026-bit/equaltiles>, `lib/hpxd.ts`, commit 229c529), the
codec of the elevation tiles (upstream `HPXD.md`), under the same license as below.
Do not edit it here: change it upstream and copy it again.

`healpix.ts` is copied unchanged from EqualTiles
(<https://github.com/kenjiyoshidahome2026-bit/equaltiles>, `lib/healpix.ts`,
commit 99ba16e1ba1ab5267d42f286987b1ac3e76873dd), MIT License, Copyright (c) 2026 Kenji Yoshida (the full text is in `LICENSE` here).
Do not edit it here: change it upstream and copy it again.

It still takes z = sin(geodetic latitude), as upstream does (SPEC section 8). Authalic bundles are
handled around it: `src/latitude.ts` hands it the authalic latitude, and turns its z back.
