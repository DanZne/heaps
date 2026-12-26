# Heaps

Heaps is a per-app and per-site VPN router for Linux. It sends the apps and sites you choose through **OpenVPN**, **VLESS**, **Cisco AnyConnect**, or **FortiVPN**; everything else on your computer connects as usual. You can run several VPNs at once.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="website/assets/vpns-dark.webp">
  <img src="website/assets/vpns-light.webp" alt="The VPNs page of the desktop app: two connected VPNs and one that is off, each a line with its apps and sites">
</picture>

It also keeps the model list and API key in [OpenCode](https://opencode.ai)'s `opencode.json` up to date.

> [!WARNING]
> **Heaps has no kill switch for apps.** If a VPN drops, its apps connect directly until the VPN is back or you stop them. [Sites](docs/user-guide.md#sites) are blocked instead. Read the [known limitations](docs/user-guide.md#known-limitations) before you rely on Heaps for privacy.

## Requirements

- Linux with systemd and cgroup v2
- A Wayland desktop, for the desktop app
- `nft` (nftables), `ip` (iproute2), and `pkexec`
- `openvpn` for OpenVPN, `openconnect` for AnyConnect and FortiVPN; VLESS needs nothing extra
- `systemd-resolved` for per-site routing (the default on Ubuntu and Fedora). Stock Debian 12 and newer omit `systemd-resolved` by default: per-app routing works without it, while per-site routing requires installing `systemd-resolved` (installing it takes over `/etc/resolv.conf`)

> [!NOTE]
> Heaps runs a root daemon (`nhd`) to configure routing and stores saved VPN credentials and API keys in plaintext under `~/.config/heaps/`. See [SECURITY.md](SECURITY.md) for the security boundaries.

## Install

Download a package for 64-bit Intel or AMD and `SHA256SUMS` from the [releases page](https://github.com/DanZne/heaps/releases). Replace `<version>` with the version you downloaded (for example, `5.4.1`) and verify the checksum before installing or running.

**Ubuntu 22.04, Debian 12, or newer.** The `.deb` installs its dependencies and adds Heaps to your app menu:

```bash
grep -F "heaps_<version>_amd64.deb" SHA256SUMS | sha256sum -c - &&
sudo apt install ./heaps_<version>_amd64.deb
```

**Other distributions.** Install the [requirements](#requirements), verify the checksum, then make the AppImage executable and run it. `--install` adds it to your app menu.

```bash
grep -F "Heaps-<version>-x86_64.AppImage" SHA256SUMS | sha256sum -c - &&
chmod +x Heaps-<version>-x86_64.AppImage &&
./Heaps-<version>-x86_64.AppImage
```

The AppImage bundles `libfuse` statically (it does not need host `libfuse2`), but mounting requires setuid `fusermount`. On `fuse3`-only or sandboxed hosts without `fusermount`, run it with `APPIMAGE_EXTRACT_AND_RUN=1 ./Heaps-<version>-x86_64.AppImage` or unpack it with `--appimage-extract`.

## Quick start

1. Open Heaps and click **Start** at the bottom of the sidebar. Your desktop asks for your password, because routing needs root.
2. Click the plus at the top right to add a VPN, then turn it on.
3. On **Apps**, choose a VPN for each app. On a VPN's page, add the sites that should always use it.

To look around without a VPN or a daemon, run `heaps --demo`. It uses made-up data and changes nothing.

## Documentation

The [website](https://danzne.github.io/heaps/) includes an interactive demo; the [user guide](docs/user-guide.md) covers the desktop and terminal apps, configuration files, [uninstalling](docs/user-guide.md#uninstall), troubleshooting, and known limitations.

To report a non-security bug, [open an issue](https://github.com/DanZne/heaps/issues). To report a security vulnerability, follow [SECURITY.md](SECURITY.md). Never include passwords, API keys, TOTP secrets, VPN configs, or links in public issues.

## License

All rights reserved. The source code is not public.
