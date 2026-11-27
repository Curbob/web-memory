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

async function shouldTrack(url) {
  const s = await settings();
  if (s.paused || !s.token) return { track: false };
  return { track: !isBlocked(url, parseBlocklist(s.blocklist)), dwellSeconds: s.dwellSeconds };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "shouldTrack") return shouldTrack(msg.url);
    if (msg.type === "visit") {
      const check = await shouldTrack(msg.visit.url);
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
