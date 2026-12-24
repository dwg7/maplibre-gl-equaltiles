# Contributing

Bug reports, fixes, tests and documentation are welcome.

## Issues

- A bug report says what you did (the demo URL with its `#zoom/lat/lon` hash, or a short code
  sample), what you expected, what happened, and the browser. The issue form asks for these.
- A feature request describes the map you want to draw and what stops you today.
- Report vulnerabilities privately, not in an issue: see [SECURITY.md](SECURITY.md).

## Pull requests

1. Fork the repository and work on a branch.
2. Write a failing test first when you change behaviour, then make it pass.
3. Run the checks:

   ```sh
   npm install
   npm run typecheck
   npm test
   npm run build
   npm run build:example
   ```

4. Update the README when you add or change an option or a URL parameter of the demo.
5. Open the pull request against `main` of this repository.

Keep a pull request to one change. Commit messages and pull requests are in English.

`src/vendor/healpix.ts` is copied from the EqualTiles repository: change it upstream, not here
([src/vendor/README.md](src/vendor/README.md)).

## License of contributions

The project is released into the public domain under the Unlicense ([LICENSE](LICENSE)). By
opening a pull request you agree that your contribution is released under the Unlicense too. Do not submit code
you cannot release so, such as code copied from projects under GPL or other incompatible licenses.

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
