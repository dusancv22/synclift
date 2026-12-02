# Diagrams

`architecture.html` is the source of the architecture diagram in the root `README.md`. It is a self-contained page: HTML, CSS, inline SVG icons and embedded font subsets. Open it in a browser to preview it; add `#dark` to the URL for the dark version.

## Render

From the repo root, after `npm ci` in `mobile/` (which installs Playwright):

```bash
node docs/diagrams/render.cjs
```

This writes `docs/images/architecture-light.png` and `docs/images/architecture-dark.png` at 2x (800 CSS px wide, 1600 px PNG). The README shows the dark one when the viewer's system uses a dark theme.

## Credits

- Icons: [Lucide](https://lucide.dev), ISC license.
- Font: [Inter](https://rsms.me/inter/), SIL Open Font License 1.1. Only the characters the diagram uses are embedded.
