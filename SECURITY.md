# Security Policy

## Reporting a vulnerability

Report security vulnerabilities privately using [GitHub Private Vulnerability Reporting](https://github.com/DanZne/heaps/security/advisories/new) on `DanZne/heaps` (or open the repository's **Security** tab and choose **Report a vulnerability**). If **Report a vulnerability** is not yet enabled on the repository, open a minimal public issue asking the maintainer to enable Private Vulnerability Reporting or provide a private contact — without including any vulnerability details or secrets.

Do **not** disclose vulnerability details in a public GitHub issue. Never include passwords, API keys, `otpauth://` TOTP secrets, VPN configs, subscription links, or raw daemon logs in public issues or pull requests.

In a private report, include:

- The Heaps version and package format (`.deb` or AppImage)
- Your Linux distribution and desktop environment
- Steps to reproduce and the observed impact (with all secrets and personal links removed)

## Supported versions

Only the latest release receives security updates.

| Version | Supported |
|---|---|
| Latest release | Yes |
| Older releases | No |

## Security boundaries

Review these boundaries before deciding where to run Heaps:

- **Privileged closed-source daemon:** `nhd` runs as `root` to manage `nftables` rules, routing tables, VPN tunnels, and `systemd-resolved` settings. All Heaps binaries (`heaps`, `nh`, `nhd`) are closed-source ("All rights reserved. The source code is not public.").
- **No kill switch for apps:** When a VPN drops, reconnects, or stops, its apps connect directly until the VPN is back or you stop them. Only listed [sites](docs/user-guide.md#sites) fail closed. Read the [known limitations](docs/user-guide.md#known-limitations) before relying on Heaps for privacy.
- **Plaintext credential storage:** Saved VPN passwords, passphrases, `otpauth://` TOTP secrets, and API keys are stored in plaintext on disk under `~/.config/heaps/` (not in an OS keyring). Saving both a VPN password and its TOTP secret places both factors in plaintext in the same directory. OpenCode backups (`~/.config/opencode/opencode.json.nh-backup` and `.nh-orig`) also retain any API keys present in `opencode.json` in plaintext.
- **Release integrity:** Current releases are not cryptographically signed. Always download `SHA256SUMS` from the [releases page](https://github.com/DanZne/heaps/releases) and verify the exact versioned package with `grep -F "<filename>" SHA256SUMS | sha256sum -c -` before installing or running it; see [Install and verify](docs/user-guide.md#install-and-verify).
