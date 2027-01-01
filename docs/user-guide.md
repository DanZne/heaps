# Heaps user guide

Heaps consists of three programs:

| Program | Role |
|---|---|
| `heaps` (`Heaps.exe`) | Desktop app (Linux, and Windows as a preview) |
| `nh` (`nh.exe`) | Terminal app and command line |
| `nhd` / `HeapsService.exe` | The daemon, which runs as root (`nhd` on Linux) or as a Windows service (`HeapsService.exe`) and owns VPN connections and kill switch rules |

Closing the desktop or terminal app leaves your VPNs and apps running. The desktop app stays in the [panel](#panel-icon).

The commands below use the names that the `.deb` installs. With the AppImage, use `./Heaps-*-x86_64.AppImage` for `heaps` and `./Heaps-*-x86_64.AppImage nh` for `nh`. In a source checkout, use `./bin/heaps` and `./bin/nh`.

## Desktop app

- **Sidebar:** opens the pages and shows the status of each VPN. Point at a VPN for details. **Settings** explains the status marks.
- **Toolbar,** at the top right of every page:
  - The plus adds a VPN.
  - The gear opens **Settings**.
  - The power button closes the apps in your VPNs, disconnects the VPNs, stops the daemon, and quits. It asks first.
- **VPNs:** shows each VPN with its apps and sites. Point at an app to launch, stop, or restart it, or to choose its VPN with **Goes…**. You can also drag an app or a site to another VPN or to **No VPN** with the mouse; `Esc` cancels.
- **A VPN's page:** holds its auto reload, apps, and sites. In a window without room for them, each is behind a button to the right of **Edit**; a yellow triangle on the button means that something there needs attention.
- **Menus:** the three dots beside an app, a VPN, or a list of configs hold the actions that you need less often, such as **Restart**, **Show connections**, and **Remove VPN**.
- **Window buttons,** at the top left: red closes the window, yellow minimizes it, and green maximizes it. To move the window, drag its top or a page's title.

| Key | Action |
|---|---|
| `Ctrl+1`, `Ctrl+2`, `Ctrl+3` | Open VPNs, Apps, or Models |
| `Ctrl+,` | Open Settings |
| `Ctrl+N` | Add a VPN |
| `Ctrl+F` | Search the page; on a page without a search, search the apps |

### Appearance

- **Theme** follows your desktop until you choose one in **Settings**.
- **Scale,** also in **Settings**, sets the size of text and controls, from 100% to 200%. The default is 125%. A window that is too small for the scale uses the largest one that fits.
- **Text scaling** of GNOME applies on top of the scale. Heaps reads it when it starts.
- **Reduced motion** of your desktop turns off the animations.

### Open at startup

The window opens when you log in to your computer. This does not start the daemon or turn on a VPN. To turn it off, use **Open at startup** in **Settings** or your desktop's own list of startup apps.

The option needs a desktop that supports autostart entries, such as GNOME or KDE Plasma. With the AppImage, open Heaps once after you move or replace the file.

### Panel icon

While Heaps runs, **H.** is in the panel of your desktop, even after you close the window. Click a VPN in its menu to open the VPN's page, or **Open app** to open the window on the VPNs page. **Shut down…** does the same as the power button, and is also how you quit Heaps itself.

Ubuntu and KDE show such icons. On a desktop that does not, closing the window quits the desktop app.

On GNOME 45 to 50, the menu can have a switch for each VPN. Install it, then log out and in once:

```bash
heaps --install-gnome
```

The switch turns the VPN on or off, and the rest of the row opens its page. With the keyboard, `Space` is the switch and `Enter` opens the page. Repeat the command after you update Heaps. To remove the menu, run `gnome-extensions uninstall heaps@danzne.github.io`.

### Apps

Heaps finds apps through your app menu. An app belongs to at most one VPN; an app without one connects directly.

A running app keeps its connection until it restarts, so Heaps offers a restart when you move an app to another VPN.

An app on AnyConnect or FortiVPN uses the VPN only for your company's networks, the ones its server names. Public sites open directly, so a check of your IP shows your usual connection. Company servers do not pass public traffic on.

Two options in **Settings** link apps to their VPN. Both are off by default:

- **Reopen my last apps** opens the apps you last used with a VPN when it connects.
- **Close apps with their VPN** closes a VPN's apps before you disconnect it. Save your work first: apps that do not close are killed after about 90 seconds. When this option is off, turning off a VPN while its apps stay open keeps those apps blocked by the kernel kill switch until you reconnect the VPN or click **Connect directly** on its page.

### Sites

A site on a VPN's list uses that VPN **in every app**, even in an app that is assigned to another VPN. No restart is needed.

To add sites, open the VPN's page and click **Add sites**. Enter one site per line, or paste page addresses:

- Only the host name counts: `https://jira.example.com/browse/1` becomes `jira.example.com`.
- Subdomains are included. If two entries match, the more specific one wins.
- A pattern covers many names at once. `*` stands for any letters, digits, and hyphens inside one part of a name, and `(com|co|tech)` for one of the alternatives. For example, `example.(com|co|tech)` covers `example.com`, `f.example.co`, and `ai.example.tech`, and `ai-*.example.com` covers `ai-1.example.com` and `ai-test.example.com`.
- A pattern must end in a fixed domain, so `example.*` does not work: list the endings instead. Other names under that domain, such as `www.example.com` for `ai-*.example.com`, still connect directly, but get only their IPv4 address.
- To move a site, drag it to another VPN on the **VPNs** page. Dropping it on **No VPN** takes it off the list, and each app then uses its own route for it. A VPN shows its first three sites there, or only their number in little space; move the others on the VPN's page.
- A site belongs to at most one VPN, and a VPN has at most 200 sites. An IP address cannot be a site.
- Some sites load content from other domains, as YouTube does from `googlevideo.com`. Heaps suggests the ones it knows. To find others, [inspect the app's connections](#inspect-connections).

What happens to a site depends on its VPN:

| VPN | The site |
|---|---|
| Connected | Uses the VPN |
| Dropped or reconnecting | Is blocked until the VPN is back, or until you click **Connect directly** on the VPN's page |
| Turned off | Connects directly after a few seconds |

> [!IMPORTANT]
> Turn off secure DNS in your browser, or it bypasses the list: **DNS over HTTPS** in Firefox, **Use secure DNS** in Chrome.

Connections that are already open keep their route until they reconnect. Heaps downloads each site's icon from the site itself, through its VPN.

### Auto reload

Auto reload reconnects a VPN that is connected but no longer works, or that has dropped. Turn it on in the card above the apps on the VPN's page, and choose a test site and a time limit from 1 minute to 24 hours. The card then shows the current state; point at it for details.

The daemon requests the test site through the VPN every 30 seconds, even while the desktop app is closed. It reconnects the VPN when the site has not answered for the time limit, and tries again after the same time if that fails. While the VPN reconnects, its apps stay blocked by the kernel kill switch.

For AnyConnect and FortiVPN, choose a test site inside the company network, and save your login and, if the server asks for a code, the authenticator link. AnyConnect always needs both. To follow the reconnects, search the logs for `auto reload`.

### Inspect connections

Choose **Show connections** in an app's menu, or click the eye button on its card on the VPNs page, to see each connection live: the site, its route, and the amount of data. Select a connection for details. Nothing is saved, and the inspection ends when you leave the page.

- HTTPS content stays encrypted. Heaps shows requests only for plain HTTP, and responses only on ports 80 and 8080.
- A name in a lighter color is a guess, based on what the address is known for. Several sites can share one address.

### Updates

The desktop and terminal apps check once at startup whether a newer version exists. The request goes to GitHub Pages and contains no identifier. Heaps never installs an update itself. To turn the check off, use **Check for updates** in **Settings**.

To update, install the new package, stop everything with the power button, and start Heaps again. Until then, the old daemon keeps running.

Do not return to a version that lacks a VPN type you use: it cannot open your configuration.

## WireGuard and Windscribe pools

- **WireGuard:** Import a `.conf` file or paste a configuration in the desktop app, terminal app, or CLI (`nh --wireguard on`). Heaps rejects shell hook directives (`PreUp`/`PostUp`/`PreDown`/`PostDown`) at import and daemon load, masks `PrivateKey` fields and wipes editor undo history on submit/cancel, and never reads `PrivateKey` back into edit forms. On Linux, Heaps prefers kernel WireGuard (`wgctrl`) with an automatic embedded `wireguard-go` fallback; on Windows it runs inside Heaps.
- **Windscribe pools:** Import a Windscribe OpenVPN config archive (`.zip` or multi-file bundle; requires Windscribe Pro or Build-a-Plan) to probe city latencies and switch cities atomically (`TunnelReq.Restart`) without dropping kill-switch protection.

## AnyConnect and FortiVPN

FortiVPN is the SSL VPN of a Fortinet FortiGate. Both types sign in to a company server with your user name and password, and carry only the company's networks.

- **One-time code:** Heaps asks for it when you connect. If you save the authenticator's `otpauth://` link, Heaps fills in the code, and asks you only if the server refuses it. That is convenient but keeps both factors on one computer.
- **Realm** (FortiVPN): add it to the host, as in `vpn.example.com/staff`.
- **Login group** (AnyConnect): if the server has several, set `authgroup` in `anyconnect.json`.

### Server certificate

Leave **Server certificate** empty, and Heaps checks the certificate itself. It does not send your password to a server that fails the check.

A server whose certificate no public authority has signed always fails. The message then shows the certificate's pin, `pin-sha256:…`. Confirm the pin with your administrator before you enter it as **Server certificate**, or you could send your password to a stranger. Heaps then accepts only this certificate; if the server gets a new key, you need the new pin.

## Models and API keys

Set the models provider and your API keys in **Settings**. Heaps supports two providers. Enter only the provider's site; Heaps adds the rest of the address:

- **OpenRouter:** enter `openrouter.ai`. Heaps reads OpenRouter's model list and checks the status of the models in the Kimi, DeepSeek, GLM and Qwen rows. The other models show as working without a check.
- **Aion:** enter your Aion site, such as `ai.example.com`.

Heaps loads the models through a connected VPN of any type except VLESS. If your server does not answer over AnyConnect, use OpenVPN. When you choose that VPN on the Models page, Heaps also adds the provider's site to the VPN's sites, so the apps that use the models reach the provider through the same VPN. With the automatic choice, the sites do not change.

- **API key:** choosing a key writes it to `~/.config/opencode/opencode.json`.
- **Model list:** Heaps writes it only if the daemon runs with `--models-write`. `scripts/run.sh` sets that option; the desktop app sets it only if you start it with `heaps --models-write`. Otherwise the daemon only logs what it would change.

A model marked **slow** works but took more than 10 seconds to answer.

To compare the file with the latest models without changing it, run `nh --models-diff`.

## Terminal app

Run `nh`. Press `?` for all keys.

| Key | Where | Action |
|---|---|---|
| `Tab`, `0`–`2`, `.` | Everywhere | Switch tabs: Overview, Apps, Models, Logs |
| Arrows, `Enter` | Overview | Select and open a VPN |
| `Space` | Overview, VPN | Connect or disconnect the VPN |
| `+`, `-` | Overview, VPN | Add a VPN or VLESS link; remove the VPN |
| `r`, `m` | Overview | Reload the models; show all models |
| `Enter` | OpenVPN, AnyConnect, FortiVPN | Connect or disconnect |
| `Enter`, `r`, `o` | VLESS | Use the config or disconnect; reload; ping |
| `→`, `←` | VLESS | Move to the app list and back |
| `l`, `x`, `r`, `t` | Apps, VPN | Launch, stop, or restart the app; assign it to the next VPN, or to none after the last |
| `Enter`, `a` | Apps | Launch the app; find new apps |
| `v`, `u` | Models | Choose the VPN for loading models; set the models provider |
| `k` | Everywhere | Manage API keys |
| `Esc` | Other screens | Return to Overview |
| `Esc` `Esc` | Overview | Stop the apps, all VPNs, and the daemon |
| `q` | Everywhere | Close the terminal app only |

App status:

| Status | Meaning |
|---|---|
| `● running` | Runs in its VPN |
| `● running · own scope` | Runs in its VPN, as a snap or browser that systemd manages separately |
| `● running · direct` | Runs without a VPN, as configured |
| `⚠ outside` | Is assigned to a VPN but connects directly, because it was not started by Heaps; press `r` to restart it |
| `⚠ partly outside` | Some of its processes connect directly |
| `⚠ wrong tunnel` | Runs in a VPN that it is not assigned to |
| `○ stopped` | Not running |

`8·3·2 apps` on a VPN means 8 assigned, 3 running, and 2 of those outside the VPN.

The terminal app has no settings for sites or auto reload, although both keep working, and it cannot inspect connections. `Esc` `Esc` leaves snaps and browsers with their own scope running, and they then connect directly. The desktop app's power button closes them too.

## Command line

```bash
nh --vpn on                  # or off; add --id openvpn2 for another VPN
nh --wireguard on            # or off; add --id wireguard2 for another WireGuard VPN
nh --vless on:main           # a source or config name; or off, reload, ping
nh --anyconnect on           # or off; asks for the one-time code
nh --fortivpn on             # or off; asks for a code if the server does
nh --run opencode            # run a terminal app inside its VPN
nh --stop-all                # stop the apps, all VPNs, and the daemon
nh --stop                    # stop the VPNs and the daemon, not the apps
```

For emergency recovery after an unexpected crash or surviving kill-switch rules, run `sudo nhd --cleanup-network` on Linux, or `HeapsService.exe --cleanup-network` as administrator on Windows.

For the terminal app's appearance, use `--theme auto|dark|light|mono` and `--flags color|emoji|code`. Run any program with `-h` for all options.

The desktop app starts the daemon for you. To start it yourself, run `sudo nhd`.

## Configuration files

Heaps keeps its configuration in `~/.config/heaps`. You rarely need to edit it.

> [!CAUTION]
> This directory contains your passwords and keys. Never share it.

```
~/.config/heaps/
  heaps.json               VPNs, auto reload, models provider
  apps.json                apps: name, id, source, optional procs and terminalCommand
  keys.json                API keys
  vpn/<id>/
    whitelist.json         ids of the assigned apps, such as ["firefox"]
    sites.json             assigned sites, such as ["jira.example.com"]
    profile.ovpn, auth.txt                    OpenVPN: profile; login or key passphrase
    wireguard.conf                            WireGuard: canonical zero-RCE profile (0600)
    provider.json, pool/                      Client-managed provider pool (e.g., Windscribe)
    sources.json                              VLESS: {"name": "https://… or vless://…"}
    anyconnect.json, pass.txt, totp.txt       AnyConnect: server settings; login; authenticator secret
    fortivpn.json, pass.txt, totp.txt         FortiVPN: the same; the server is host:port
```

Heaps also writes these files:

| Path | Contents |
|---|---|
| `~/.config/net-handler/state.json` | Your choices in the apps, no secrets |
| `~/.local/share/applications/heaps.desktop` | The app menu entry that `--install` writes. Delete it when you replace the AppImage with the `.deb`, or the menu may show Heaps twice |
| `~/.config/autostart/heaps.desktop` | Opens the desktop app at login, see [Open at startup](#open-at-startup) |
| `~/.cache/heaps/` | Site icons |
| `~/.config/opencode/opencode.json` | See [Models and API keys](#models-and-api-keys). Heaps keeps two backups beside it, `.nh-backup` and `.nh-orig`, which can contain an API key |

Versions before 0.5.0 used `~/.heaps`. Heaps moves that directory the first time it starts while the daemon is stopped.

## Troubleshooting

### Read the logs

In the desktop app, open **Settings > Open logs**. If the daemon does not start, read its log directly:

| Daemon started by | Log |
|---|---|
| Desktop app | `journalctl -u heaps-daemon` |
| `scripts/run.sh` | `~/.local/state/net-handler/nhd.log` |

### Check an app's route

Compare your public address inside and outside the VPN's slice:

```bash
systemd-run --user --pty --slice=nh-vless.slice curl -s https://ifconfig.me
```

```bash
curl -s https://ifconfig.me
```

The slices are `nh-ovpn.slice`, `nh-vless.slice`, `nh-ac.slice`, and `nh-forti.slice`. A second VPN of the same type has a number, as in `nh-ovpn2.slice`. Test AnyConnect and FortiVPN with a company address, because they carry nothing else.

### Check a site's route

While the VPN is connected, the site resolves to an address that starts with `198.19.`. This placeholder exists only on your computer.

```bash
resolvectl query jira.example.com
```

### Check that a VPN left nothing behind

After you disconnect a VPN, its table (`nh_ovpn`, `nh_vless`, `nh_ac`, or `nh_forti`) no longer exists:

```bash
sudo nft list tables
```

## Known limitations

Neither app supports screen readers.

**Apps**

- **Kill switch boundaries:** When a VPN drops, auto-reloads, switches VLESS servers, or turns off while its apps stay open, Heaps keeps those apps blocked fail-closed in `nftables` (and flushes their active conntrack entries) until the VPN reconnects or you click **Connect directly**. Stopping the daemon itself clears its rules, so stop VPN apps first (or use **Stop everything**).
- The names that apps look up do not go through their VPN: your computer's resolver asks for them directly, so your network can see them. This does not apply to listed [sites](#sites), or to an app that uses its own DNS over HTTPS, which in turn bypasses the site list.
- Heaps does not route IPv6. While a full-tunnel VPN (OpenVPN or VLESS) is connected, IPv6 is blocked for its apps so they use IPv4; split-tunnel VPNs (AnyConnect and FortiVPN) keep public IPv6 reachable while routing company IPv4 CIDRs through the tunnel.
- On Linux, VPNs do not connect on a computer started with IPv6 turned off in the kernel (`ipv6.disable=1`). Nothing leaks: the connection fails. Turn IPv6 back on in the kernel and block it in your network settings instead.
- Snaps and Chromium-based apps are routed a moment after they start, so their first connections can be direct. This also requires the desktop or terminal app to be running; the panel icon is enough.
- In a terminal window that Heaps opens, only the first shell uses the VPN. New tabs do not.
- An app whose process name differs from its command appears as stopped while it runs outside Heaps.

**Sites**

- Containers, virtual machines, and programs with their own DNS settings bypass the list.
- The list applies to all users of the computer.
- `ping` gets its answer from your computer, not from the site.

**VPN types**

- AnyConnect and FortiVPN: public sites on their lists do not load through them, and company host names resolve only for listed sites. Logins that need a browser or a client certificate are not supported.
- FortiVPN: the IPsec VPN of a FortiGate is not supported.
- Heaps shows other VPN clients but never stops them. Cisco's own client can block Heaps with its firewall.
