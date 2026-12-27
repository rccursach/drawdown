# Brewers Party : Drawdown

A mobile-first web app for recording pour-over recipes and how they tasted. It works offline, can be installed, and keeps all data on your device. In English and Spanish.

## Development

Needs Node 24. The browser tests use your installed Chrome.

```bash
npm install
npm run dev
npm run lint
npm test
npm run test:e2e
```

Every push to `main` runs all checks and then publishes to GitHub Pages.

See [SPEC.md](SPEC.md) for how the app behaves and how the code is layered.
