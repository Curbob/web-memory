// Measures how long a page is visible. Only after the dwell time passes, and only
// if the background says the site isn't blocked, it reads the page text.
(() => {
  const MAX_CHARS = 60000;
  let currentUrl = location.href;
  let visibleMs = 0;
  let dwellMs = null;   // null = not tracking this URL
  let sent = false;

  async function check() {
    visibleMs = 0; sent = false; dwellMs = null;
    try {
      const r = await chrome.runtime.sendMessage({ type: "shouldTrack", url: currentUrl });
      if (r && r.track) dwellMs = (r.dwellSeconds || 12) * 1000;
    } catch { /* extension reloaded */ }
  }

  function pageText() {
    const root = document.querySelector("article") || document.querySelector("[role=main]") ||
                 document.querySelector("main") || document.body;
    const desc = document.querySelector('meta[name="description"], meta[property="og:description"]');
    let text = (desc ? desc.content + "\n\n" : "") + (root ? root.innerText : "");
    if (root !== document.body && text.length < 500 && document.body) text += "\n\n" + document.body.innerText;
    text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    return text.slice(0, MAX_CHARS);
  }

  function visit() {
    return {
      url: location.href,
      title: document.title || location.href,
      text: pageText(),
      visited_at: new Date().toISOString()
    };
  }

  async function send(force = false) {
    sent = true;
    try { return await chrome.runtime.sendMessage({ type: "visit", visit: visit(), force }); }
    catch (e) { return { sent: false, reason: String(e) }; }
  }

  setInterval(() => {
    if (location.href !== currentUrl) {   // single-page-app navigation
      currentUrl = location.href;
      check();
      return;
    }
    if (dwellMs === null || sent || document.visibilityState !== "visible") return;
    visibleMs += 1000;
    if (visibleMs >= dwellMs) send();
  }, 1000);

  chrome.runtime.onMessage.addListener((msg, _s, reply) => {
    if (msg.type === "logNow") { send(true).then(reply); return true; }
  });

  check();
})();
