const $ = id => document.getElementById(id);
let tab;

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const s = { ...DEFAULTS, ...(await chrome.storage.sync.get(Object.keys(DEFAULTS))) };
  $("paused").checked = s.paused;

  const st = $("status");
  if (!s.token) { st.textContent = "Add the helper token in Settings."; st.className = "bad"; }
  else {
    const h = await chrome.runtime.sendMessage({ type: "health" });
    if (h.status === 200) {
      st.textContent = (h.body.ai ? "Helper running, summaries on" : "Helper running, no API key (no summaries)") +
        (h.pending ? ` · ${h.pending} waiting to send` : "");
      st.className = "ok";
    } else if (h.status === 401) { st.textContent = "Helper rejected the token."; st.className = "bad"; }
    else { st.textContent = (h.error || "Helper error " + h.status); st.className = "bad"; }
  }
  if (tab && tab.url && isBlocked(tab.url, parseBlocklist(s.blocklist))) {
    $("block").disabled = true; $("block").textContent = "This site is blocked";
  }
}

$("paused").onchange = e => chrome.storage.sync.set({ paused: e.target.checked });

$("logNow").onclick = async () => {
  try {
    const r = await chrome.tabs.sendMessage(tab.id, { type: "logNow" });
    $("logNow").textContent = r && r.sent ? "Sent ✓" : "Not sent: " + ((r && r.reason) || "unknown");
  } catch { $("logNow").textContent = "Can't log this page (reload it first)"; }
};

$("block").onclick = async () => {
  const host = new URL(tab.url).hostname.replace(/^www\./, "");
  const { blocklist = DEFAULTS.blocklist } = await chrome.storage.sync.get("blocklist");
  await chrome.storage.sync.set({ blocklist: blocklist.trimEnd() + "\n" + host });
  $("block").disabled = true; $("block").textContent = "Blocked " + host;
};

init();
