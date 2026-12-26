# Heaps Public Repo — Contributor & Agent Guide

This repository hosts the public documentation (`README.md`, `docs/user-guide.md`, `SECURITY.md`, `CHANGELOG.md`), the static landing page and interactive demo (`website/`), and the GitHub Actions release/website workflows (`.github/`). Application and daemon source code (`heaps`, `nh`, `nhd`) are maintained outside this public repository.

## Key Invariants (Do Not Break)

- **Cache-busting markers in `website/index.html`:** Keep exact double-quoted `href="style.css"` and `src="main.js"` (even alongside `defer`) so `.github/workflows/website.yml`'s `sed` + `grep -qx 2` check continues to pass.
- **CSP in `website/index.html`:** Keep `style-src-attr 'unsafe-inline'` in `<meta http-equiv="Content-Security-Policy">` (required for `website/main.js` drag `app.style.transform`), and never place `frame-ancestors` inside a `<meta>` CSP tag.
- **Styling & stacking in `website/style.css`:** Preserve `:root` color tokens as designed, and never add `contain: layout` on `.lane` (it clips `.app.drag` stacking during pointer drag).
- **Workflow concurrency in `.github/workflows/release.yml`:** Workflow-level `concurrency` evaluates before job `if:` guards — keep skipped draft/prerelease `edited` events partitioned into a separate concurrency group (`github.run_id`) so they cannot cancel an active deploy.
- **Fail-closed checksum verification in docs & website:** Always use `grep -F "<exact-filename>" SHA256SUMS | sha256sum -c -` chained with `&&` (never `--ignore-missing` or shell wildcards like `heaps_*_amd64.deb`).
- **Asset references:** Keep `website/assets/vpns-light.webp` and `website/assets/vpns-dark.webp` (referenced by `README.md`).

## Verification Commands

```bash
actionlint -verbose
node --check website/main.js
# Verify website.yml cache-bust replacement hits exactly 2 attributes
sed -E 's/(href="style\.css|src="main\.js)"/\1?v=test"/g' website/index.html | grep -c '?v=test"' | grep -qx 2
```
