# Security policy

## Supported versions

Only the latest release published on [DanZne/heaps](https://github.com/DanZne/heaps/releases) receives security fixes. Always verify release downloads against the attached `SHA256SUMS` file before installing.

## Reporting a vulnerability

Do **not** open a public GitHub issue for a security vulnerability.

Report vulnerabilities privately through GitHub Security Advisories on the public repository:

- <https://github.com/DanZne/heaps/security/advisories/new>

`DanZne/heaps` is the public repository for releases, issues, and security advisories. Fixes ship as a new release.

Include as much of the following as you can:

- Heaps version and package type (`.deb`, AppImage, or Windows `.exe`)
- Operating system and version; on Linux also the kernel version and `nft --version`
- Minimal reproduction steps or proof of concept
- Expected security impact

We aim to acknowledge reports within 7 days and coordinate disclosure until a patched release is published.

## Privilege model and scope

Only `nhd` (Linux daemon, root) and `HeapsService.exe` (Windows SCM service, `LocalSystem`) run with elevated privileges. The desktop app (`heaps` / `Heaps.exe`) and terminal app (`nh` / `nh.exe`) run unprivileged as the desktop user and talk to the daemon over an owner-gated local socket checked with `SO_PEERCRED` (Linux) or a user-SID DACL (Windows).

### Where credentials are stored

Heaps stores client credentials (`keys.json`), tunnel profiles (`profile.ovpn`, `auth.txt`, `wireguard.conf`), and provider manifests in the user's configuration store under strict per-user filesystem permissions:

- **Linux:** `0600` files inside `0700` directories under `~/.config/heaps` (`NOFOLLOW`/inode-checked by `nhd`).
- **Windows:** Protected owner-only DACL (`SYSTEM`, `Administrators`, and the owning user SID only; no inherited `BUILTIN\Users` access) under `%LOCALAPPDATA%\Heaps`, with admin-only `wfp-owner.sid` enforcing cross-user kill-switch isolation across reboots.

**Explicit boundary:** OS keychain (Windows Credential Manager/DPAPI, Linux Secret Service) integration is not built yet. Until then, the security boundary is **same-UID file-ACL isolation**: Heaps defends the user-to-`root`/`LocalSystem` boundary and cross-user isolation against other local accounts, not isolation against malicious code already executing as the same user UID/SID.

High-priority issues in scope:

- Local privilege escalation from the desktop user or another local user to `root` through `nhd` (IPC parsing, store/symlink/TOCTOU reads, OpenVPN profile sanitization, `openconnect --script` staging, or `nft`/`ip` command generation)
- Cross-user abuse of local loopback listeners (VLESS TProxy or per-site routing in `198.19.0.0/16`)
- SSRF or protocol downgrade in daemon HTTP fetches (site icons, subscriptions, models URL)
- Bypass of the per-app kernel kill switch for apps running inside `nh-*.slice` or tracked scopes
- Exposure of credentials, one-time codes, authenticator secrets, API keys, VLESS links, or visited sites in logs, error messages, command lines, clipboard, or overly permissive files

## Known limitations (out of scope)

The following behaviors are documented limitations rather than vulnerabilities:

- **Per-app DNS queries:** Assigned apps use the host's local resolver directly (except listed sites or apps using DNS over HTTPS); per-app DNS redirection is tracked as an open design decision.
- **Snap and browser startup window:** Snaps and Chromium-based apps are routed once systemd creates their dynamic `.scope` and the client reports it to `nhd`, so their earliest connections can leave directly.
- **Stopping the daemon:** Stopping `nhd` removes its `nftables` rules; stop VPN apps first or use **Stop everything**.
- **Same-UID local attackers:** Another process running as the same desktop user already owns `~/.config/heaps` and socket access. Heaps defends the user-to-`root` boundary and isolation from other local UIDs, not isolation between processes of the same user.
- **Out-of-band traffic:** Containers, VMs, browsers with DNS over HTTPS bypassing per-site lists, additional tabs opened inside a Heaps-launched terminal, public IPv6 on split-tunnel AnyConnect/FortiVPN, saving TOTP secrets on the same device, and threats that already have `root` or physical access.
