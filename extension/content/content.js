// Knowhow AdShield Chrome - cosmetic filtering + quiet site-specific ad handling
(() => {
  const host = location.hostname.replace(/^www\./, "");
  const is = (d) => host === d || host.endsWith("." + d);
  const onYouTube = is("youtube.com") || is("youtube-nocookie.com");
  const bump = (n = 1) => { try { chrome.runtime.sendMessage({ type: "bump", n }).catch(() => {}); } catch {} };

  const GENERIC = [
    "ins.adsbygoogle", "[id^='google_ads_iframe']", "[id^='div-gpt-ad']", "[id^='google_ads']",
    "iframe[src*='doubleclick.net']", "iframe[src*='googlesyndication.com']", "iframe[src*='/ads/']",
    "iframe[src*='advert']", "iframe[name*='google_ads']", "[class*='adsbygoogle']",
    ".ad-banner", ".ad-container", ".ad-slot", ".ad-wrapper", ".ad-unit", ".advert",
    ".advertisement", ".advertising", ".sponsored-content", ".sponsored-post",
    "[data-ad-slot]", "[data-ad-unit]", "[data-ad]", "[data-advertisement]",
    "[data-google-query-id]", "[aria-label='Advertisement']", "[aria-label='advertisement']",
    "[id^='taboola-']", ".taboola", ".OUTBRAIN", "[data-widget-id^='AR_']", ".outbrain-widget",
    "#ad-top", "#ad-bottom", "#ad-sidebar", "#top-ad", "#bottom-ad", ".adsbox", ".pub_300x250",
    ".text-ad", ".textAd", ".banner-ad", ".bannerAd", ".sticky-ad", ".popup-ad", ".interstitial-ad",
    "amp-ad", "amp-embed[type='taboola']", "[class^='GoogleActiveViewElement']",
    "[data-testid*='ad-']", "[data-testid*='advert']"
  ];
  // YouTube: only feed/page ad surfaces. The player's own ad containers are left alone
  // (hiding them is something YouTube can notice); in-player ads are skipped instead.
  const SITES = [
    { match: ["youtube.com"], css: [
      "ytd-ad-slot-renderer", "ytd-in-feed-ad-layout-renderer", "ytd-banner-promo-renderer",
      "ytd-promoted-sparkles-web-renderer", "ytd-promoted-video-renderer", "ytd-display-ad-renderer",
      "ytd-statement-banner-renderer", "ytd-companion-slot-renderer", "ytd-action-companion-ad-renderer",
      "ytd-player-legacy-desktop-watch-ads-renderer", "#masthead-ad", "#panels ytd-ads-engagement-panel-content-renderer",
      ".ytp-ad-overlay-container", ".ytp-ad-image-overlay",
      "ytd-merch-shelf-renderer", "ytm-promoted-sparkles-web-renderer", "ytm-companion-ad-renderer",
      "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)"
    ] },
    { match: ["google.com"], css: [
      "#tads", "#tadsb", "#bottomads", "#tvcap", "[data-text-ad]", "div[aria-label='Ads']",
      "div.commercial-unit-desktop-top", "div.commercial-unit-desktop-rhs", "#rhs .cu-container"
    ] },
    { match: ["open.spotify.com"], css: [
      "[data-testid='upgrade-button']", "[data-testid='ad-slot']", ".main-leaderboardComponent-container",
      "[data-testid='leaderboard-ad']", "[aria-label='Advertisement']", "div[class*='ad-container']",
      "[data-testid='premium-upsell']"
    ] },
    { match: ["facebook.com", "messenger.com"], css: [
      "[data-pagelet='RightRail'] [data-pagelet^='FeedUnit'] a[href*='/ads/']",
      "[data-pagelet='RightRail'] div:has(> div > a[href*='ads/about'])",
      "div[role='complementary'] div:has(> a[href*='/ads/about'])"
    ] },
    { match: ["instagram.com"], css: [] }
  ];

  const site = SITES.find(s => s.match.some(is));
  const selectors = [];
  const hiddenSeen = new WeakSet();
  const AD_TOKEN = /(^|[-_\s])(ad|ads|advert|advertisement|sponsor|sponsored|promoted|taboola|outbrain)([-_\s]|$)|^(ad|ads)(container|unit|slot|wrapper|banner|box|placeholder)/i;
  const AD_TEXT = /^(advertisement|advertising|sponsored|promoted|paid advertisement)$/i;
  const WARNING_TEXT = /(disable|turn off|remove)\s+(your\s+)?ad\s*block(er|ing)|ad\s*block(er)?\s+(detected|is enabled)|please\s+disable\s+your\s+adblock/i;

  function hideElement(el) {
    if (!el || el.nodeType !== 1 || el.dataset.khAdshieldHidden === "1") return false;
    if (el.matches("html,body,main,header,footer,nav")) return false;
    el.dataset.khAdshieldHidden = "1";
    el.style.setProperty("display", "none", "important");
    el.style.setProperty("visibility", "hidden", "important");
    bump();
    return true;
  }

  function injectCSS() {
    // One rule per selector so an unsupported selector can't invalidate the rest.
    const css = selectors.map(s => `${s} { display:none !important; visibility:hidden !important; }`).join("\n");
    // Preferred: the browser applies it (no <style> node for the page to find).
    try {
      chrome.runtime.sendMessage({ type: "css", css }).catch(() => fallbackStyle(css));
    } catch { fallbackStyle(css); }
  }
  function fallbackStyle(css) {
    if (onYouTube) return; // never leave a trace in YouTube's DOM
    const st = document.createElement("style");
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function hasAdToken(el) {
    const id = el.id || "";
    const cls = typeof el.className === "string" ? el.className : "";
    const attrs = ["data-ad", "data-ad-unit", "data-ad-slot", "data-advertisement"];
    return AD_TOKEN.test(id) || AD_TOKEN.test(cls) || attrs.some(a => el.hasAttribute(a));
  }

  function findAdLabelContainer(el) {
    let node = el;
    for (let i = 0; i < 5 && node && node !== document.body; i++, node = node.parentElement) {
      if (hasAdToken(node) || node.matches("iframe, ins, [data-ad], [data-ad-unit], [data-ad-slot]")) return node;
    }
    const parent = el.parentElement;
    return parent && !parent.matches("body,html,main,header,footer,nav") ? parent : el;
  }

  // Heuristic scan for self-hosted ads on ordinary sites. Not run on YouTube, where guessing
  // by class name could hide parts of the player.
  function scanSelfHostedAds(root = document) {
    if (onYouTube || !settings.cosmeticEnabled || !root.querySelectorAll) return;
    const candidates = root.querySelectorAll("div,aside,section,article,iframe,ins,img,a,[role='complementary']");
    for (const el of candidates) {
      if (el.dataset.khAdshieldHidden === "1") continue;
      if (hasAdToken(el)) { hideElement(el); continue; }
      if (el.matches("img,iframe,ins") && /(^|[\/_?&=.-])(ad|ads|advert|banner)([\/_?&=.-]|$)/i.test(
        [el.getAttribute("src"), el.getAttribute("srcset"), el.getAttribute("alt"), el.getAttribute("title")].join(" ")
      )) { hideElement(el); continue; }
      const text = (el.childElementCount <= 1 ? el.textContent : "").trim();
      if (text && text.length < 100 && AD_TEXT.test(text)) hideElement(findAdLabelContainer(el));
      else if (text && text.length < 180 && WARNING_TEXT.test(text)) hideElement(el);
    }
  }

  function countHidden() {
    scanSelfHostedAds();
    let n = 0;
    for (const s of selectors) {
      let list; try { list = document.querySelectorAll(s); } catch { continue; }
      list.forEach(el => { if (!hiddenSeen.has(el)) { hiddenSeen.add(el); n++; } });
    }
    if (n) bump(n);
  }

  // ---------- YouTube (quiet mode) ----------
  // Runs only in this isolated world: no patched page functions, no request blocking, no DOM
  // markers. The ad is allowed to load and is then finished instantly; the skip button is clicked.
  function youtube() {
    const SKIP = [".ytp-skip-ad-button", ".ytp-ad-skip-button", ".ytp-ad-skip-button-modern",
                  ".ytp-ad-skip-button-slot button", ".ytp-ad-skip-button-container button"].join(",");
    const CLOSE = ".ytp-ad-overlay-close-button";
    const WALL = "ytd-enforcement-message-view-model";
    let touched = false, prevMuted = false, prevRate = 1;

    function tick() {
      try {
        const player = document.querySelector("#movie_player, .html5-video-player");
        const video = player && player.querySelector("video");
        const adOn = player && (player.classList.contains("ad-showing") || player.classList.contains("ad-interrupting"));
        if (adOn && video) {
          if (!touched) { touched = true; prevMuted = video.muted; prevRate = video.playbackRate || 1; bump(); }
          const skip = document.querySelector(SKIP);
          if (skip) skip.click();
          video.muted = true;
          // Play the ad through at top speed instead of jumping to its end, so it still
          // plays and finishes the way a real view does (no seek, no instant "ended").
          video.playbackRate = 16;
          if (video.paused) video.play().catch(() => {});
        } else if (touched && video) {
          touched = false;
          video.muted = prevMuted;
          video.playbackRate = prevRate;
          // Nudge the real video if it was left paused/black right after the ad.
          setTimeout(() => { if (video.paused && !video.ended) video.play().catch(() => {}); }, 700);
        }
        const close = document.querySelector(CLOSE);
        if (close) { close.click(); bump(); }

        // If YouTube shows its "ad blockers aren't allowed" wall, remove it and resume playback.
        const wall = document.querySelector(WALL);
        if (wall) {
          (wall.closest("tp-yt-paper-dialog") || wall).remove();
          document.querySelectorAll("tp-yt-iron-overlay-backdrop").forEach(el => el.remove());
          const v = document.querySelector("video");
          if (v && v.paused) v.play().catch(() => {});
          bump();
        }
      } catch { /* never throw into the page */ }
    }
    setInterval(tick, 250);
  }

  // ---------- Spotify Web Player ----------
  function spotify() {
    let wasAd = false;
    function isAd() {
      if (document.querySelector("[data-testid='context-item-info-ad-subtitle'], [data-testid='ad-type-ad']")) return true;
      const t = document.title || "";
      if (/^(Advertisement|Spotify\s*[-–]\s*Advertisement)/i.test(t)) return true;
      const w = document.querySelector("[data-testid='now-playing-widget']");
      return !!(w && /\bAdvertisement\b/i.test(w.getAttribute("aria-label") || w.textContent || ""));
    }
    function tick() {
      const ad = isAd();
      const media = document.querySelectorAll("audio, video");
      if (ad) {
        if (!wasAd) { wasAd = true; bump(); }
        media.forEach(m => { m.muted = true; try { m.playbackRate = 16; } catch {} });
        const next = document.querySelector("[data-testid='control-button-skip-forward']");
        if (next && !next.disabled) next.click();
      } else if (wasAd) {
        wasAd = false;
        media.forEach(m => { m.muted = false; try { m.playbackRate = 1; } catch {} });
      }
    }
    setInterval(tick, 300);
  }

  // ---------- Facebook / Instagram sponsored posts ----------
  function social() {
    const LABEL = /^(sponsored|promoted|paid partnership|publicidad|patrocinado|gesponsert|sponsoris[ée]|प्रायोजित)$/i;
    function scan() {
      document.querySelectorAll("div[role='article'], article, div[data-pagelet^='FeedUnit']").forEach(post => {
        if (post.dataset.khChecked) return;
        post.dataset.khChecked = "1";
        let sponsored = !!post.querySelector("a[href*='/ads/about'], a[href*='ad_id='], a[href*='/ads/']");
        if (!sponsored) {
          const spans = post.querySelectorAll("span, a, div[dir='auto']");
          for (const el of spans) {
            if (el.childElementCount <= 1 && el.textContent && el.textContent.length < 20 && LABEL.test(el.textContent.trim())) { sponsored = true; break; }
          }
        }
        if (sponsored) { post.style.setProperty("display", "none", "important"); bump(); }
      });
    }
    setInterval(scan, 700);
    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  }

  // ---------- start ----------
  function start(hideInstagramFeed) {
    if (settings.cosmeticEnabled) selectors.push(...(onYouTube ? [] : GENERIC), ...(site ? site.css : []));
    if (hideInstagramFeed && is("instagram.com")) selectors.push("main article", "main div[role='feed']", "main section article");
    if (settings.focusMode) {
      if (is("youtube.com")) selectors.push("ytd-reel-shelf-renderer", "ytd-rich-shelf-renderer[is-shorts]");
      if (is("instagram.com")) selectors.push("a[href^='/reels/']", "a[href^='/explore/']");
    }
    if (selectors.length) injectCSS();
    scanSelfHostedAds();
    if (settings.cosmeticEnabled && !onYouTube) {
      let scanQueued = false;
      const queueScan = () => {
        if (scanQueued) return;
        scanQueued = true;
        requestAnimationFrame(() => { scanQueued = false; scanSelfHostedAds(); countHidden(); });
      };
      new MutationObserver(queueScan).observe(document.documentElement, {
        childList: true, subtree: true, attributes: true,
        attributeFilter: ["class", "id", "src", "alt", "title", "data-ad", "data-ad-unit"]
      });
    }
    if (settings.cosmeticEnabled) setInterval(countHidden, 5000);
    if (settings.youtubeAssist && is("youtube.com")) youtube();
    if (settings.youtubeAssist && is("open.spotify.com")) spotify();
    if (settings.socialEnabled && (is("facebook.com") || is("instagram.com"))) social();
  }

  let settings = {};
  chrome.storage.local.get({ enabled:true, paused:[], hideInstagramFeed:false, cosmeticEnabled:true, socialEnabled:true, youtubeAssist:true, focusMode:false }).then(st => {
    settings = st;
    if (!st.enabled || (st.paused||[]).some(p => host===p || host.endsWith("."+p))) return;
    start(st.hideInstagramFeed);
  }).catch(() => {});
})();
