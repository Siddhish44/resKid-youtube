(() => {
  const defaults = { enabled: true, dailyMinutes: 60, videoLimit: 10, shortLimit: 10, allowChannels: [], blockedWords: [] };
  let settings = defaults;
  let usage = { date: new Date().toLocaleDateString('en-CA'), seconds: 0, videos: 0, shorts: 0, seen: [] };
  let lastPath = location.pathname;
  let lastTick = Date.now();
  let attachedVideo;
  let redirectingForShortLimit = false;
  let redirectingForDailyLimit = false;
  let overlay;
  const today = () => new Date().toLocaleDateString('en-CA');

  function getUsage() {
    if (usage.date !== today()) usage = { date: today(), seconds: 0, videos: 0, shorts: 0, seen: [] };
  }
  async function persist() { getUsage(); await chrome.storage.local.set({ usage }); }
  async function sync() {
    const data = await chrome.storage.local.get(['settings', 'usage']);
    settings = { ...defaults, ...(data.settings || {}) };
    if (data.usage) usage = { ...usage, ...data.usage };
    getUsage();
    apply();
  }
  function isShort() { return location.pathname.startsWith('/shorts/'); }
  function timeLimitReached() {
    getUsage();
    return usage.seconds >= settings.dailyMinutes * 60;
  }
  function shortLimitReached() { getUsage(); return usage.shorts >= settings.shortLimit; }
  function videoLimitReached() { getUsage(); return usage.videos >= settings.videoLimit; }
  function channelText(card) {
    const links = [...card.querySelectorAll('a[href*="/channel/"],a[href*="/@"],a[href*="/c/"],a[href*="/user/"]')];
    return links.map(a => `${a.textContent} ${a.getAttribute('href')}`).join(' ').toLowerCase();
  }
  function cardBlocked(card) {
    const details = [...card.querySelectorAll('a, [title], [aria-label]')].map(el => `${el.textContent || ''} ${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`).join(' ');
    const text = `${card.innerText || ''} ${details} ${channelText(card)}`.toLowerCase();
    if (settings.blockedWords.some(w => w && text.includes(w.toLowerCase()))) return true;
    if (settings.allowChannels.length) {
      const channel = channelText(card);
      return !settings.allowChannels.some(w => channel.includes(w.toLowerCase()));
    }
    return false;
  }
  function currentContentBlocked() {
    const title = document.querySelector('h1.ytd-watch-metadata, h1 yt-formatted-string, ytd-watch-metadata h1')?.innerText || document.title;
    const channel = document.querySelector('#owner, ytd-channel-name, #channel-name')?.innerText || '';
    const text = `${title} ${channel}`.toLowerCase();
    if (settings.blockedWords.some(w => w && text.includes(w.toLowerCase()))) return true;
    if (settings.allowChannels.length) return !settings.allowChannels.some(w => channel.toLowerCase().includes(w.toLowerCase()));
    return false;
  }
  function hide(card, hidden) {
    card.dataset.familyFeedHidden = hidden ? '1' : '0';
    card.style.display = hidden ? 'none' : '';
  }
  function ensureOverlay() {
    if (overlay?.isConnected) return;
    overlay = document.createElement('div');
    overlay.id = 'family-feed-limit';
    Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '2147483647', background: 'rgba(15,23,42,.32)', display: 'none', alignItems: 'center', justifyContent: 'center', font: '16px system-ui', color: '#192338', cursor: 'not-allowed' });
    overlay.innerHTML = '<div id="family-feed-message" style="max-width:420px;text-align:center;padding:26px 32px;background:#fff;border-radius:16px;box-shadow:0 18px 60px rgba(15,23,42,.22)"></div>';
    document.documentElement.appendChild(overlay);
  }
  function apply() {
    ensureOverlay();
    const dailyTimeLock = settings.enabled && timeLimitReached();
    const videoLock = settings.enabled && location.pathname.startsWith('/watch') && videoLimitReached();
    const restrictedLock = settings.enabled && (location.pathname.startsWith('/watch') || isShort()) && currentContentBlocked();
    if (dailyTimeLock && (location.pathname.startsWith('/watch') || isShort()) && !redirectingForDailyLimit) {
      redirectingForDailyLimit = true;
      location.replace('/');
    }
    if (settings.enabled && isShort() && shortLimitReached() && !redirectingForShortLimit) {
      redirectingForShortLimit = true;
      location.replace('/');
    }
    const locked = videoLock || restrictedLock;
    overlay.style.display = locked ? 'flex' : 'none';
    const message = overlay.querySelector('#family-feed-message');
    let messageHtml = '';
    if (dailyTimeLock) {
      messageHtml = '<h2 style="margin:0">Daily limit reached</h2>';
    } else if (videoLock) {
      messageHtml = '<h2 style="margin:0">Video limit reached</h2>';
    } else if (restrictedLock) {
      messageHtml = '<h2 style="margin:0 0 8px">This video is restricted</h2><p style="color:#64748b">Your family’s YouTube rules say this content is unavailable.</p>';
    }
    if (message.innerHTML !== messageHtml) message.innerHTML = messageHtml;
    document.querySelectorAll('ytd-rich-item-renderer,ytd-video-renderer,ytd-grid-video-renderer,ytd-compact-video-renderer,ytd-reel-item-renderer,ytd-reel-video-renderer,ytm-shorts-lockup-view-model,yt-lockup-view-model').forEach(card => {
      const isShortCard = card.matches('ytd-reel-item-renderer,ytd-reel-video-renderer,ytm-shorts-lockup-view-model') || !!card.querySelector('a[href^="/shorts/"]');
      const hidden = settings.enabled && (cardBlocked(card) || isShortCard && shortLimitReached());
      hide(card, hidden);
    });
    const video = document.querySelector('video.html5-main-video');
    if (video) {
      video.style.visibility = '';
      if ((locked || dailyTimeLock) && !video.paused) video.pause();
    }
  }
  document.addEventListener('click', (event) => {
    if (!settings.enabled || !timeLimitReached()) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    let path;
    try { path = new URL(link.href, location.href).pathname; } catch { return; }
    if (path.startsWith('/watch') || path.startsWith('/shorts/')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign('/');
    }
  }, true);
  function countCurrent() {
    if (!settings.enabled || !location.pathname.startsWith('/watch') && !isShort()) return;
    getUsage();
    const key = `${isShort() ? 'short:' : 'video:'}${location.pathname}`;
    if (usage.seen.includes(key)) return;
    usage.seen = [...usage.seen.slice(-500), key];
    if (isShort()) usage.shorts++; else usage.videos++;
    persist();
    apply();
  }
  function tick() {
    const now = Date.now();
    const elapsed = Math.min(10, Math.floor((now - lastTick) / 1000));
    lastTick = now;
    const video = document.querySelector('video.html5-main-video');
    if (settings.enabled && video && !video.paused && !video.ended && document.visibilityState === 'visible') {
      getUsage(); usage.seconds += elapsed; persist(); apply();
    }
    if (location.pathname !== lastPath) lastPath = location.pathname;
    const currentVideo = document.querySelector('video.html5-main-video');
    if (currentVideo && currentVideo !== attachedVideo) {
      attachedVideo = currentVideo;
      currentVideo.addEventListener('playing', countCurrent);
    }
    if (currentVideo && !currentVideo.paused) countCurrent();
    apply();
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.settings) settings = { ...defaults, ...(changes.settings.newValue || {}) };
    if (changes.usage) usage = { ...usage, ...(changes.usage.newValue || {}) };
    apply();
  });
  new MutationObserver(() => { countCurrent(); apply(); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('yt-navigate-finish', () => { attachedVideo = null; apply(); });
  sync();
  setInterval(tick, 5000);
})();
