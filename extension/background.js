importScripts("defaults.js");

const RETRY_KEY = "pendingVisits";
const MAX_PENDING = 200;

async function settings() {
  return { ...DEFAULTS, ...(await chrome.storage.sync.get(Object.keys(DEFAULTS))) };
}

async function post(s, visit) {
  const res = await fetch(s.helperUrl.replace(/\/$/, "") + "/visit", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Web-Memory-Token": s.token },
    body: JSON.stringify(visit)
  });
  if (res.status === 401) throw Object.assign(new Error("Token rejected"), { permanent: true });
  if (!res.ok) throw new Error("Helper returned " + res.status);
}

async function queueForRetry(visit) {
  const { [RETRY_KEY]: pending = [] } = await chrome.storage.local.get(RETRY_KEY);
  pending.push(visit);
  await chrome.storage.local.set({ [RETRY_KEY]: pending.slice(-MAX_PENDING) });
}

async function flushPending() {
  const { [RETRY_KEY]: pending = [] } = await chrome.storage.local.get(RETRY_KEY);
  if (!pending.length) return;
  const s = await settings();
  const left = [];
  for (const v of pending) {
    try { await post(s, v); } catch { left.push(v); }
  }
  await chrome.storage.local.set({ [RETRY_KEY]: left });
}

async function helperGet(s, path, params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(s.helperUrl.replace(/\/$/, "") + path + (qs ? "?" + qs : ""),
    { headers: { "X-Web-Memory-Token": s.token } });
  if (!res.ok) throw new Error(res.status === 401 ? "Helper rejected the token" : "Helper returned " + res.status);
  return res.json();
}

// ---- "seen before" badge: shows how many times you've visited the page in this tab

const lastBadgeUrl = {};

async function updateBadge(tabId, url) {
  if (!url || lastBadgeUrl[tabId] === url) return;
  lastBadgeUrl[tabId] = url;
  const clear = () => chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
  const s = await settings();
  if (!s.token || !s.showBadge || isBlocked(url, parseBlocklist(s.blocklist))) return clear();
  try {
    const { found, note } = await helperGet(s, "/lookup", { url: safeUrl(url) });
    if (lastBadgeUrl[tabId] !== url) return;          // tab moved on meanwhile
    if (!found) return clear();
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#6c4ce0" });
    await chrome.action.setBadgeText({ tabId, text: note.visits > 99 ? "99+" : String(note.visits) });
    await chrome.action.setTitle({ tabId,
      title: `Seen before: ${note.visits} visit${note.visits === 1 ? "" : "s"}, last ${note.last_visited.replace("T", " ")}` });
  } catch {
    clear();                                          // helper offline: just show nothing
  }
}

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url) delete lastBadgeUrl[tabId];
  if (info.status === "complete" || info.url) updateBadge(tabId, tab.url);
});
chrome.tabs.onRemoved.addListener(tabId => { delete lastBadgeUrl[tabId]; });

async function shouldTrack(url) {
  const s = await settings();
  if (s.paused || !s.token) return { track: false };
  return { track: !isBlocked(url, parseBlocklist(s.blocklist)), dwellSeconds: s.dwellSeconds };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "shouldTrack") return shouldTrack(msg.url);
    if (msg.type === "visit") {
      if (isSignInPage(msg.visit.url)) return { sent: false, reason: "sign-in pages are never logged" };
      const check = await shouldTrack(msg.visit.url);
      msg.visit.url = safeUrl(msg.visit.url);
      if (msg.visit.title.includes("://")) msg.visit.title = msg.visit.url;
      if (!check.track && !msg.force) return { sent: false, reason: "blocked or paused" };
      const s = await settings();
      try {
        await post(s, msg.visit);
        flushPending();
        return { sent: true };
      } catch (e) {
        if (!e.permanent) await queueForRetry(msg.visit);
        return { sent: false, reason: e.message };
      }
    }
    if (msg.type === "lookup" || msg.type === "search") {
      const s = await settings();
      if (!s.token) return { error: "Add the helper token in Settings." };
      try {
        return msg.type === "lookup"
          ? await helperGet(s, "/lookup", { url: safeUrl(msg.url) })
          : await helperGet(s, "/search", { q: msg.q, limit: msg.limit || 20 });
      } catch (e) {
        return { error: e.message === "Failed to fetch" ? "Helper not reachable" : e.message };
      }
    }
    if (msg.type === "health") {
      const s = await settings();
      try {
        const res = await fetch(s.helperUrl.replace(/\/$/, "") + "/health",
          { headers: { "X-Web-Memory-Token": s.token } });
        const { [RETRY_KEY]: pending = [] } = await chrome.storage.local.get(RETRY_KEY);
        return { status: res.status, body: res.ok ? await res.json() : null, pending: pending.length };
      } catch (e) {
        return { status: 0, error: "Helper not reachable at " + s.helperUrl };
      }
    }
  })().then(sendResponse);
  return true;
});

chrome.alarms.create("retry", { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === "retry") flushPending(); });
