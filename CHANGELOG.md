# Changelog

## 2.3.0
- Popup motion layer: drifting glows, pulsing logo, spinning halo and self-drawing check on the status shield, staggered entrances, hover lift, count-up stats. Respects `prefers-reduced-motion`.
- Animated README artwork (banner, how-it-works diagram, dividers).
- CI checks and tag-based release workflow.

## 2.2.1
- YouTube: an `allowAllRequests` rule now disables all blocking inside YouTube pages, including frames they embed.
- YouTube: ads are played through at 16× instead of seeking to their end, and the main video is nudged to resume afterwards.

## 2.2.0 (Chrome edition)
- Forked from Knowhow AdShield 2.1.0.
- Removed rules that blocked YouTube's own ad and logging endpoints; all rules ignore requests started from YouTube.
- Cosmetic CSS applied through `scripting.insertCSS` instead of a `<style>` node; no DOM markers on YouTube.
- Removed the "hide player ad container" selectors and the heuristic scanner on YouTube.
- Added removal of YouTube's ad-blocker popup.
- Added Google Search ad hiding, about 30 more blocked domains, and Spotify web ad muting.
