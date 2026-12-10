<div align="center">

<img src="assets/banner.svg" alt="Knowhow AdShield, Chrome Edition" width="100%">

<br>

[![Release](https://img.shields.io/github/v/release/KnowhowOrg/Knowhow-AdShield-Chrome?style=for-the-badge&color=8b78ff&labelColor=0b0d17)](https://github.com/KnowhowOrg/Knowhow-AdShield-Chrome/releases)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-67d8e8?style=for-the-badge&labelColor=0b0d17)](extension/manifest.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-65e0b0?style=for-the-badge&labelColor=0b0d17)](LICENSE)
[![Built for Chrome](https://img.shields.io/badge/Built_for-Chrome-ff6b8a?style=for-the-badge&labelColor=0b0d17&logo=googlechrome&logoColor=white)](#-install)

### Block ads on every site. Keep YouTube quiet.

[**Download**](https://github.com/KnowhowOrg/Knowhow-AdShield-Chrome/releases/latest) &nbsp;·&nbsp; [**Install**](#-install) &nbsp;·&nbsp; [**How it works**](#-how-it-works) &nbsp;·&nbsp; [**Privacy**](#-privacy)

</div>

<img src="assets/divider.svg" width="100%" alt="">

## ✨ Highlights

| | |
|---|---|
| 🛡️ **All-site blocking** | 225 ad and tracker domains blocked at the network level with Chrome's `declarativeNetRequest`, plus cosmetic hiding for banners, sponsored blocks and Google Search ads. |
| 🎬 **Quiet YouTube mode** | Doesn't block YouTube's own requests, doesn't patch the page and leaves no trace in the page. In-video ads are muted and played through at 16×; the skip button is clicked for you. |
| 🚧 **Wall remover** | If YouTube throws up its "ad blockers aren't allowed" popup, it's removed and playback resumes. |
| 🎛️ **Control popup** | Animated dashboard with a master switch, per-site pause, module toggles, live counters and your own block and allow lists. |
| ⚡ **Light** | No background polling, no remote servers, no tracking. Manifest V3 service worker only wakes when needed. |
| 🔒 **Private by design** | Settings and counters stay in your browser. Nothing is sent anywhere. |

<img src="assets/divider.svg" width="100%" alt="">

## 🧠 How it works

<img src="assets/how-it-works.svg" alt="Animated diagram: ad requests are stopped at the rule engine on normal sites; on YouTube ads are muted and sped up while nothing is blocked" width="100%">

**On every site except YouTube**, requests to known ad and tracker domains are cancelled by the rule engine before they leave your browser, and leftover ad containers are hidden.

**On YouTube**, blocking is deliberately switched off for the whole page (an `allowAllRequests` rule covers the page and every frame it embeds). YouTube watches for failed ad and logging requests, so we don't create any. Instead the content script notices the player entering ad mode, mutes it, plays the ad through at top speed, clicks *Skip* when it appears, then restores your volume and speed. Page-hiding CSS is applied by Chrome itself via `scripting.insertCSS`, so there is no `<style>` element or custom attribute for the page to find.

<img src="assets/divider.svg" width="100%" alt="">

## 📦 Install

### Option A: from a release (recommended)

1. Download the latest **`Knowhow-AdShield-Chrome-vX.Y.Z.zip`** from [Releases](https://github.com/KnowhowOrg/Knowhow-AdShield-Chrome/releases/latest) and unzip it.
2. Open **`chrome://extensions`** and switch on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder (the one containing `manifest.json`).
4. Pin the shield icon from the puzzle-piece menu, then hard-refresh any open tabs (**Ctrl/Cmd + Shift + R**).

### Option B: from source

```bash
git clone https://github.com/KnowhowOrg/Knowhow-AdShield-Chrome.git
```

Then **Load unpacked** and pick the **`extension/`** folder.

> [!TIP]
> Run only **one** ad blocker at a time. Two blockers fighting over the same page is one of the most common reasons YouTube notices.

<img src="assets/divider.svg" width="100%" alt="">

## 🎛️ The popup

<div align="center">
<img src="assets/popup-preview.png" alt="AdShield popup preview" width="340">
</div>

| Module | What it does |
|---|---|
| **Cosmetic ad hiding** | Hides banners, overlays and ad slots on every site. |
| **Social sponsored posts** | Filters detected sponsored posts on Facebook and Instagram. |
| **YouTube assistance** | Quiet YouTube mode (and Spotify web ad muting). |
| **Instagram feed hide** | Hides the main Instagram feed when you want to focus. |
| **Focus mode** | Hides Shorts, Reels and discovery shelves. |

**Filters tab:** add your own domains to block, or to always allow. **Controls tab:** reset the counter or restore defaults. **Pause here** disables protection for just the current site.

<img src="assets/divider.svg" width="100%" alt="">

## ⚠️ Honest notes

- YouTube changes its player often. If ads or a black screen come back after an update, open an [issue](https://github.com/KnowhowOrg/Knowhow-AdShield-Chrome/issues) with what you see. The fix is usually a small selector update in `extension/content/content.js`.
- No ad blocker can promise to be undetectable. This one is designed to give YouTube as little as possible to detect.
- Built and tested for **Google Chrome**. Other Chromium browsers may work but aren't a target.
- Ads are skipped, not removed from the video stream. They still load; you just don't sit through them.

## 🔒 Privacy

No analytics, no accounts, no network calls of its own. Why each permission is needed:

| Permission | Why |
|---|---|
| `declarativeNetRequest` | Block ad and tracker requests. |
| `declarativeNetRequestFeedback` | Show the "blocked this tab" counter in the popup. |
| `storage` | Keep your settings, lists and counters locally. |
| `activeTab`, `tabs` | Know which site the popup is showing, for **Pause here**. |
| `scripting` | Let the browser apply the ad-hiding stylesheet. |
| Host access (`<all_urls>`) | Hide ads and handle video players on any site. |

## 🗂️ Project structure

```text
Knowhow-AdShield-Chrome/
├── extension/               ← the Chrome extension (load this folder)
│   ├── manifest.json
│   ├── background.js        service worker: rules, badge, stats, CSS injection
│   ├── content/content.js   cosmetic filtering + YouTube / Spotify / social handling
│   ├── rules/ads.json       static ad and tracker ruleset
│   ├── popup/               animated popup (html, css, js)
│   └── icons/
├── assets/                  animated README artwork (SVG)
├── scripts/package.sh       build a release zip locally
└── .github/workflows/       CI checks + automatic release on tag
```

## 🛠️ Development

```bash
./scripts/package.sh          # → dist/Knowhow-AdShield-Chrome-vX.Y.Z.zip
```

After editing, open `chrome://extensions` and press the reload arrow on the card.

**Releasing:** bump `version` in `extension/manifest.json` (and the popup footer), commit, then tag and push:

```bash
git tag v2.3.0 && git push origin v2.3.0
```

The **Release** workflow checks the tag matches the manifest, zips `extension/`, and publishes a GitHub release with notes.

## 🙏 Credits

Chrome edition of [Knowhow AdShield](https://github.com/KnowhowOrg/Knowhow-Adblock) by Knowhow Labs, reworked for quiet YouTube handling, all-site coverage and a motion-polished popup.

## 📄 License

[MIT](LICENSE). YouTube, Google, Chrome and Spotify are trademarks of their respective owners; this project is not affiliated with or endorsed by them.

<div align="center">
<img src="assets/divider.svg" width="60%" alt="">
<sub>Made with 💜 by Knowhow Labs</sub>
</div>
