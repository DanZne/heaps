# Heaps user guide

Heaps consists of three programs:

| Program | Role |
|---|---|
| `heaps` | Desktop app |
| `nh` | Terminal app and command line |
| `nhd` | Daemon that runs as root and owns the VPN connections |

Closing the desktop or terminal app leaves your VPNs and apps running. The desktop app stays in the [panel](#panel-icon).

The commands below use the names that the `.deb` installs. With the AppImage, use `./Heaps-<version>-x86_64.AppImage` for `heaps` and `./Heaps-<version>-x86_64.AppImage nh` for `nh`.

## Install and verify

Download `SHA256SUMS` alongside `heaps_<version>_amd64.deb` or `Heaps-<version>-x86_64.AppImage` from the [releases page](https://github.com/DanZne/heaps/releases), and verify the exact file before installing or running it (replace `<filename>` with the downloaded `.deb` or AppImage name):

```bash
grep -F "<filename>" SHA256SUMS | sha256sum -c -
```

Filtering `SHA256SUMS` to the target filename prevents a stale `SHA256SUMS` in `~/Downloads` from silently verifying an older file. Always pass the exact versioned filename (not wildcards such as `*`) to `apt install` or when running the AppImage. Current releases are not cryptographically signed; `SHA256SUMS` verifies that your download matches the published release file.

- **Debian 12 and newer:** Stock Debian omits `systemd-resolved` by default. Per-app routing works without it, while per-site routing ([Sites](#sites)) requires installing `systemd-resolved`. Installing `systemd-resolved` takes over `/etc/resolv.conf`.
- **AppImage and FUSE:** The AppImage bundles `libfuse` statically (it does not need host `libfuse2`), but mounting still requires setuid `fusermount`. On `fuse3`-only or sandboxed hosts without `fusermount`, run it without mounting using `APPIMAGE_EXTRACT_AND_RUN=1 ./Heaps-<version>-x86_64.AppImage`, or unpack it with `./Heaps-<version>-x86_64.AppImage --appimage-extract`.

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

Two options in **Settings** link apps to their VPN. Both are off by default:

- **Reopen my last apps** opens the apps you last used with a VPN when it connects.
- **Close apps with their VPN** closes a VPN's apps before you disconnect it. Save your work first: apps that do not close are killed after about 90 seconds.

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

The daemon requests the test site through the VPN every 30 seconds, even while the desktop app is closed. It reconnects the VPN when the site has not answered for the time limit, and tries again after the same time if that fails. While the VPN reconnects, its apps connect directly.

For AnyConnect and FortiVPN, choose a test site inside the company network, and save your login and, if the server asks for a code, the authenticator link. AnyConnect always needs both. To follow the reconnects, search the logs for `auto reload`.

### Inspect connections

Choose **Show connections** in an app's menu, or click the eye button on its card on the VPNs page, to see each connection live: the site, its route, and the amount of data. Select a connection for details. Nothing is saved, and the inspection ends when you leave the page.

- HTTPS content stays encrypted. Heaps shows requests only for plain HTTP, and responses only on ports 80 and 8080.
- A name in a lighter color is a guess, based on what the address is known for. Several sites can share one address.

### Updates

The desktop and terminal apps check once at startup whether a newer version exists. The request goes to GitHub Pages and contains no identifier. Heaps never installs an update itself. To turn the check off, use **Check for updates** in **Settings**.

To update, verify `SHA256SUMS` for the new package, install it, stop everything with the power button, and start Heaps again. Until then, the old daemon keeps running.

Do not return to a version that lacks a VPN type you use: it cannot open your configuration.

## AnyConnect and FortiVPN

FortiVPN is the SSL VPN of a Fortinet FortiGate. Both types sign in to a company server with your user name and password, and carry only the company's networks.

- **One-time code:** Heaps asks for it when you connect. If you save the authenticator's `otpauth://` link (`totp.txt`) alongside your password (`pass.txt`), Heaps fills in the code and asks you only if the server refuses it. Both files are stored in plaintext under `~/.config/heaps/`, which collapses two-factor authentication into a single factor on disk.
- **Corporate VPN policy:** Before connecting a company AnyConnect or FortiVPN account through Heaps, check your organization's IT and MFA rules on third-party clients and credential storage. If [auto reload](#auto-reload) is enabled with saved credentials, repeated retries after a password change can trigger account lockouts.
- **Realm** (FortiVPN): add it to the host, as in `vpn.example.com/staff`.
- **Login group** (AnyConnect): if the server has several, set `authgroup` in `anyconnect.json`.

### Server certificate

Leave **Server certificate** empty, and Heaps checks the certificate itself. It does not send your password to a server that fails the check.

A server whose certificate no public authority has signed always fails. The message then shows the certificate's pin, `pin-sha256:…`. Confirm the pin with your administrator before you enter it as **Server certificate**, or you could send your password to a stranger. Heaps then accepts only this certificate; if the server gets a new key, you need the new pin.

## Models and API keys

Set the models URL and your API keys in **Settings**. Heaps loads the models through a connected VPN of any type except VLESS. If your server does not answer over AnyConnect, use OpenVPN.

- **API key:** choosing a key writes it to `~/.config/opencode/opencode.json` (see [Configuration files](#configuration-files) for the `.nh-backup` and `.nh-orig` backups Heaps keeps beside it).
- **Model list:** Heaps writes it only if the daemon runs with `--models-write`. Start the desktop app with `heaps --models-write` (or start the daemon directly with `sudo nhd --models-write`) to enable writing; otherwise the daemon only logs what it would change.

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
| `v`, `u` | Models | Choose the VPN for loading models; set the models URL |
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
nh --vless on:main           # a source or config name; or off, reload, ping
nh --anyconnect on           # or off; asks for the one-time code
nh --fortivpn on             # or off; asks for a code if the server does
nh --run opencode            # run a terminal app inside its VPN
nh --stop-all                # stop the apps, all VPNs, and the daemon
nh --stop                    # stop the VPNs and the daemon, not the apps
```

For the terminal app's appearance, use `--theme auto|dark|light|mono` and `--flags color|emoji|code`. Run any program with `-h` for all options.

The desktop app starts the daemon for you. To start it yourself, run `sudo nhd`.

## Configuration files

Heaps keeps its configuration in `~/.config/heaps`. You rarely need to edit it.

> [!CAUTION]
> This directory stores your VPN passwords, passphrases, `otpauth://` TOTP secrets, and API keys in plaintext on disk (not in an OS keyring). Never share it.

```
~/.config/heaps/
  heaps.json               VPNs, auto reload, models URL
  apps.json                apps: name, id, source, optional procs and terminalCommand
  keys.json                API keys
  vpn/<id>/
    whitelist.json         ids of the assigned apps, such as ["firefox"]
    sites.json             assigned sites, such as ["jira.example.com"]
    profile.ovpn, auth.txt                    OpenVPN: profile; login or key passphrase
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
| `~/.config/opencode/opencode.json` | See [Models and API keys](#models-and-api-keys). Heaps keeps `.nh-backup` and `.nh-orig` beside it, which retain any API keys from `opencode.json` in plaintext until deleted |

Versions before 0.5.0 used `~/.heaps`. Heaps moves that directory the first time it starts while the daemon is stopped.

## Uninstall

1. **Stop your VPNs and the daemon first.** Click the power button in the desktop app (or **Shut down…** in the panel menu), or run `nh --stop-all`. If the apps are not running, stop the daemon with `sudo systemctl stop heaps-daemon` (or stop `nhd` directly if you started it manually). Stopping cleanly before removing the package lets Heaps remove its `nftables` rules and `systemd-resolved` site routes; you can confirm nothing remains with `sudo nft list tables` (see [Check that a VPN left nothing behind](#check-that-a-vpn-left-nothing-behind)).
2. **Remove Heaps:**
   - **`.deb` package:**
     ```bash
     sudo apt remove heaps
     ```
   - **AppImage:** delete your `Heaps-<version>-x86_64.AppImage` file, and remove the app menu entry if you used `--install`:
     ```bash
     rm -f ~/.local/share/applications/heaps.desktop
     ```
3. **Remove the GNOME extension (optional).** If you installed the GNOME panel menu, uninstall it:
   ```bash
   gnome-extensions uninstall heaps@danzne.github.io
   ```
4. **Delete leftover config, autostart, cache, and secret files.** Removing the package or AppImage leaves your user files behind. To wipe saved plaintext credentials, TOTP secrets, API keys, startup entries, and caches cleanly, delete the paths that exist on your machine:
   - `~/.config/heaps/` — VPN profiles, assigned apps and sites, saved passwords (`auth.txt`, `pass.txt`), TOTP secrets (`totp.txt`), and API keys (`keys.json`)
   - `~/.config/net-handler/` — app UI state (`state.json`)
   - `~/.config/autostart/heaps.desktop` — login startup entry created when **Open at startup** is enabled (applies to both `.deb` and AppImage)
   - `~/.cache/heaps/` — cached site icons
   - `~/.heaps` — legacy configuration directory from versions before 0.5.0, if still present
   - `~/.config/opencode/opencode.json.nh-backup` and `~/.config/opencode/opencode.json.nh-orig` — OpenCode backup files (leave `opencode.json` itself if you still use OpenCode)

## Troubleshooting

### Read the logs

In the desktop app, open **Settings > Open logs**. If the daemon does not start, read its log from systemd:

```bash
journalctl -u heaps-daemon
```

If you started the daemon manually with `sudo nhd`, its output goes directly to that terminal.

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

- Heaps has no kill switch: when a VPN drops, its apps connect directly.
- In two cases, apps can connect directly although Heaps shows their VPN as connected: after OpenVPN has reconnected by itself, and after you sign out and in while a VPN is on. Turn the VPN off and on again.
- The names that apps look up do not go through their VPN: your computer's resolver asks for them directly, so your network can see them. This does not apply to listed [sites](#sites), or to an app that uses its own DNS over HTTPS, which in turn bypasses the site list.
- Heaps does not route IPv6. While a VPN is connected, IPv6 is blocked for its apps, and they use IPv4.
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
- VLESS: the addresses that its apps connect to are written to the [daemon's log](#read-the-logs). Do not share that log.
- Heaps shows other VPN clients but never stops them. Cisco's own client can block Heaps with its firewall.
