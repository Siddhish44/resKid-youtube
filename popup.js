const defaults = { enabled: true, dailyMinutes: 60, videoLimit: 10, shortLimit: 10, allowChannels: [], blockedWords: [] };
const $ = (id) => document.getElementById(id);
const lines = (value) => value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const today = () => new Date().toLocaleDateString('en-CA');

async function passwordHash(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function setupGate() {
  const data = await chrome.storage.local.get(['parentPasswordHash', 'parentPasswordSalt']);
  const firstSetup = !data.parentPasswordHash || !data.parentPasswordSalt;
  $('confirm-password').hidden = !firstSetup;
  $('confirm-password').required = firstSetup;
  $('password').autocomplete = firstSetup ? 'new-password' : 'current-password';
  $('gate-title').textContent = firstSetup ? 'Create parent password' : 'Parent access';
  $('gate-help').textContent = firstSetup ? 'Set a password to protect these settings.' : 'Enter your password to open settings.';
  $('gate-button').textContent = firstSetup ? 'Create password' : 'Unlock settings';
  $('gate-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const password = $('password').value;
    $('gate-error').textContent = '';
    try {
      if (password.length < 4) { $('gate-error').textContent = 'Use at least 4 characters.'; return; }
      if (firstSetup) {
        if (password !== $('confirm-password').value) { $('gate-error').textContent = 'Those passwords do not match.'; return; }
        const salt = crypto.randomUUID();
        const hash = await passwordHash(password, salt);
        await chrome.storage.local.set({ parentPasswordHash: hash, parentPasswordSalt: salt });
        unlock();
      } else {
        const hash = await passwordHash(password, data.parentPasswordSalt);
        if (hash !== data.parentPasswordHash) { $('gate-error').textContent = 'Password not recognised.'; return; }
        unlock();
      }
    } catch (error) {
      $('gate-error').textContent = 'Could not verify the password. Reload the extension and try again.';
    }
  });
}

function unlock() {
  $('gate').hidden = true;
  $('settings-panel').hidden = false;
  loadSettings();
}

function applyTheme(theme) {
  const dark = theme === 'dark';
  document.body.dataset.theme = dark ? 'dark' : 'light';
  $('theme-label').textContent = dark ? 'Light' : 'Dark';
  $('theme-symbol').textContent = dark ? '☼' : '☾';
  $('theme-toggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
}

function updateControlState(active) {
  const pill = $('control-state');
  pill.dataset.state = active ? 'active' : 'inactive';
  $('control-state-text').textContent = active ? 'ACTIVE' : 'NOT ACTIVE';
}

async function loadControlState() {
  const { settings } = await chrome.storage.local.get('settings');
  updateControlState((settings || defaults).enabled !== false);
}

async function loadTheme() {
  const { theme } = await chrome.storage.local.get('theme');
  applyTheme(theme === 'dark' ? 'dark' : 'light');
}

async function toggleTheme() {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  await chrome.storage.local.set({ theme: next });
}

async function loadSettings() {
  const data = await chrome.storage.local.get(['settings', 'usage']);
  const s = { ...defaults, ...(data.settings || {}) };
  $('enabled').checked = s.enabled;
  updateControlState(s.enabled);
  $('minutes').value = s.dailyMinutes;
  $('videoLimit').value = s.videoLimit;
  $('shortLimit').value = s.shortLimit;
  $('allowChannels').value = s.allowChannels.join('\n');
  $('blockedWords').value = s.blockedWords.join('\n');
  const u = data.usage?.date === today() ? data.usage : { seconds: 0, videos: 0, shorts: 0 };
  $('time-used').textContent = `${Math.floor(u.seconds / 60)} / ${s.dailyMinutes} min`;
  $('time-bar').style.width = `${Math.min(100, u.seconds / (s.dailyMinutes * 60) * 100)}%`;
  $('counts').textContent = `Videos: ${u.videos} / ${s.videoLimit} · Shorts: ${u.shorts} / ${s.shortLimit}`;
}

async function save(event) {
  event.preventDefault();
  const settings = {
    enabled: $('enabled').checked,
    dailyMinutes: Math.min(600, Math.max(1, Number($('minutes').value))),
    videoLimit: Math.min(500, Math.max(0, Number($('videoLimit').value))),
    shortLimit: Math.min(500, Math.max(0, Number($('shortLimit').value))),
    allowChannels: lines($('allowChannels').value),
    blockedWords: lines($('blockedWords').value)
  };
  await chrome.storage.local.set({ settings });
  $('status').textContent = 'Settings saved';
  await loadSettings();
  setTimeout(() => $('status').textContent = '', 1800);
}

async function resetToday() {
  const usage = { date: today(), seconds: 0, videos: 0, shorts: 0, seen: [] };
  await chrome.storage.local.set({ usage });
  $('reset-status').textContent = 'Today’s limits have been reset.';
  await loadSettings();
  setTimeout(() => $('reset-status').textContent = '', 2000);
}

$('settings').addEventListener('submit', save);
$('reset').addEventListener('click', resetToday);
$('enabled').addEventListener('change', () => updateControlState($('enabled').checked));
$('theme-toggle').addEventListener('click', toggleTheme);
loadTheme();
loadControlState();
setupGate();
