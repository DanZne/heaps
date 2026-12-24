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
- `systemd-resolved` for per-site routing (the default on Ubuntu and Fedora, not on Debian)

## Install

Download a package for 64-bit Intel or AMD from the [releases page](https://github.com/DanZne/heaps/releases).

**Ubuntu 22.04, Debian 12, or newer.** The `.deb` installs its dependencies and adds Heaps to your app menu:

```bash
sudo apt install ./heaps_*_amd64.deb
```

**Other distributions.** Install the [requirements](#requirements), then make the AppImage executable and run it. `--install` adds it to your app menu.

```bash
chmod +x Heaps-*-x86_64.AppImage
```

```bash
./Heaps-*-x86_64.AppImage
```

## Quick start

1. Open Heaps and click **Start** at the bottom of the sidebar. Your desktop asks for your password, because routing needs root.
2. Click the plus at the top right to add a VPN, then turn it on.
3. On **Apps**, choose a VPN for each app. On a VPN's page, add the sites that should always use it.

To look around without a VPN or a daemon, run `heaps --demo`. It uses made-up data and changes nothing.

## Documentation

The [user guide](docs/user-guide.md) covers the desktop and terminal apps, configuration files, troubleshooting, and known limitations.

To report a problem, [open an issue](https://github.com/DanZne/heaps/issues). Never include passwords, keys, or links from your configuration.

## License

All rights reserved. The source code is not public.
