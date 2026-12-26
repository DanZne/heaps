# Changelog

All notable changes to this public repository (website, workflows, documentation, and security policy) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Security

- Added [SECURITY.md](SECURITY.md) with GitHub Private Vulnerability Reporting (PVR) instructions, repository Security-tab fallback, and security boundary disclosures.
- Added `<meta http-equiv="Content-Security-Policy">` (permitting `style-src-attr 'unsafe-inline'` for interactive demo drag transforms without `frame-ancestors` meta warnings) and `<meta name="referrer" content="no-referrer">` to `website/index.html`.
- Hardened `website/main.js` with `CSS.escape()` selector escaping, strict `typeof v !== 'string'` version validation, `replaceAll('{v}', v)`, and explicit `button.type = 'button'` on copy controls.
- Replaced wildcard package install snippets in `README.md` and `website/index.html` with exact-versioned, `&&`-chained `grep -F "<file>" SHA256SUMS | sha256sum -c -` checksum verification commands and `SHA256SUMS` download links.
- Pinned all GitHub Actions in `.github/workflows/website.yml` to 40-character commit SHAs, pinned runners to `ubuntu-24.04`, added `timeout-minutes`, validated semver release tags (`^v[0-9]+(\.[0-9]+)+$`), verified all 3 release assets (`.deb`, `.AppImage`, `SHA256SUMS`), and added HTTP 404 handling with bounded retries for transient API failures.
- Extended `.github/workflows/release.yml` to `[released, unpublished, deleted, edited]`, skipped draft/prerelease `edited` redeploys, and partitioned skipped runs out of the active concurrency group.
- Added `.github/dependabot.yml` for weekly `github-actions` updates.

### Changed

- Updated `website/index.html`, `README.md`, and `docs/user-guide.md` to disclose closed-source licensing, root `nhd` daemon privileges, stock Debian 12+ `systemd-resolved` behavior, AppImage `fusermount` / `APPIMAGE_EXTRACT_AND_RUN=1` execution, OpenCode `opencode.json` updates, silent direct-fallback cases, browser DoH, VLESS `journald` logging, update checks, and screen-reader limits.
- Added `## Uninstall` to `docs/user-guide.md` covering leftover config, secret, and autostart paths, and removed dead `scripts/run.sh` references.
- Improved interactive demo drag performance and mobile responsiveness in `website/main.js` and `website/style.css` (cached lane rects, `rAF` transform coalescing, `setPointerCapture` / `Escape` / `blur` guards, font preloads, `defer` on `main.js`, copy-button timer race fix, and `320px–380px` mobile layout fixes while keeping `:root` palette tokens unchanged).
- Added `AGENTS.md` and `CHANGELOG.md` documenting repository invariants and verification checks for contributors and AI agents.

### Removed

- Removed unused `website/assets/icons/chrome.svg`.
