# Milenium Rebuild 1.1.3 — release candidate

Date: 4 December 2026
Milestone: R75
Status: **final frozen release candidate**; no feature work.

## Artifacts

| Kind | File | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| Installer | `desktop/dist/Milenium Rebuild Setup 1.1.3.exe` | 130,900,831 | `2B7E30D281DDC9DD41D6BE428FB304AF892FA8D81CC05B55F25DFD38E1BBBCD5` |
| Portable | `desktop/dist/Milenium Rebuild Portable 1.1.3.exe` | 118,322,936 | `AC96A520888FCF83C5EAAAEA70564DB22E50F54345CF7B0AF55DA431B0116EC3` |
| Unpacked | `desktop/dist/win-unpacked/Milenium Rebuild.exe` | 249,978,368 | `C255A8BCBC803F5C355BB5152871FEF8F3953B89EAC687FA200C96974F62FC65` |

Checksums:

```
SHA256SUMS.txt
release-manifest.json
```

## Release archive

```
release/Milenium-Rebuild-1.1.3-win64.zip
249,249,850 bytes
SHA-256 D3C56FF56A4B36AFA03AB16F953496F9AD0BE7FFDA41E1DCE184493032EA46C0
```

The archive contains both binaries, a bundle README, the manifest and checksums.
It was extracted and verified entry by entry.

## Install

Run:

```
desktop\dist\Milenium Rebuild Setup 1.1.3.exe
```

- per-user NSIS install;
- default location `%LOCALAPPDATA%\Programs\Milenium Rebuild`;
- Start Menu and Desktop shortcuts;
- silent option: `/S`;
- uninstall from Apps & Features or the install directory.

## Portable

Run:

```
desktop\dist\Milenium Rebuild Portable 1.1.3.exe
```

- no installation;
- extracts to `%TEMP%`;
- keeps user and session data in `Milenium Rebuild Data` beside the exe;
- falls back to `%APPDATA%` if the folder cannot be created.

## Verification

- 406 Node checks passed;
- 100 browser checks passed, 0 console errors;
- spot and outlined text now register page font resources;
- `spot-font-resources.pdf` validated with pypdf;
- packaged app launched from `resources/app/index.html`;
- 31-page document, Ink coverage dialog and R63 colour-spec fix verified;
- installer install/launch/uninstall tested;
- 1.0.0 -> 1.1.0 and 1.1.1 -> 1.1.2 upgrades tested;
- portable no-install launch, data isolation and fallback tested;
- production Milenium Designer 7.0 was not touched.

## Platform

- Windows x64;
- Electron 45.4.1;
- electron-builder 26.18.0;
- offline-first; no production server or Oracle connection.

## Limits

- Binaries are unsigned; SmartScreen will warn.
- No auto-update channel.
- PDF/X, OutputIntent and ICC output profiles are not implemented.
- DeviceN multi-ink is not implemented.
- EPS is structurally verified only; no independent EPS renderer.
- Coverage/TAC are geometric estimates.
- No CTP/RIP or printed-sheet validation.
- Production Oracle schema and server workflow remain **not inspected**.

## Source baseline

```
61 source files / 15,837 lines
36 Node test modules
152 documentation files
33 screenshots
```

## Evidence

- `docs/143-R71-font-export-audit.md`
- `docs/144-feature-inventory-R71.md`
- `docs/117-R58-release-candidate.md`
- `docs/141-R70-portable-fallback.md`




