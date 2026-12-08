# Firmware Selector Custom Overlay

This repository builds a static `www` artifact for the OpenWrt Firmware Selector.
The upstream source remains unchanged and is pinned to a specific commit via `upstream.lock.yml`.

## Structure

- `overlay/www/`: custom files that are overlaid onto the upstream `www/`
- `scripts/build-overlay.sh`: reproducibly builds `www.tar.gz` and `www.tar.gz.sha256`
- `tests/js/`: unit and integration tests for custom helper functions and upstream compatibility

## Testing feeds

`testing_feeds` in `custom-config.js` adds a "Testing-Pakete verwenden" checkbox for the OpenWrt branches listed under `branches` (currently 24.10 and 25.12). It is hidden for other versions.

When checked, the build request gets:

- the Weimarnetz and Freifunk testing feeds in `repositories`, with `repositories_mode: "append"`, so the stable feeds stay active and the higher version wins
- the feed signing key in `repository_keys` (PEM for apk, usign for opkg)
- the package `weimarnetz-feed-apk-testing` or `weimarnetz-feed-opkg-testing`, so the device keeps using testing after flashing

`?channel=testing` in the URL pre-checks the box. The ASU server must allow the feed URL in `repository_allow_list`.

## Build

Requirements:
- `git`
- `tar`
- `sha256sum` or `shasum`
- `node` (only for tests)

Example:

```bash
./scripts/build-overlay.sh \
  --upstream-dir ../firmware-selector-openwrt-org \
  --output-dir dist
```

Output:
- `dist/www/` (final directory)
- `dist/www.tar.gz`
- `dist/www.tar.gz.sha256`

## Tests

```bash
UPSTREAM_DIR=../firmware-selector-openwrt-org node --test tests/js/*.test.js
```

## Release Process

1. Update the upstream commit in `upstream.lock.yml`.
2. Run build and tests locally/in CI.
3. Publish `www.tar.gz` and checksum as release artifacts.
4. Roll out deployment via `weimarnetz/playbooks`.
