const fields = ["helperUrl", "token", "dwellSeconds", "blocklist"];
const $ = id => document.getElementById(id);
const say = t => { $("msg").textContent = t; };

async function load() {
  const s = { ...DEFAULTS, ...(await chrome.storage.sync.get(Object.keys(DEFAULTS))) };
  fields.forEach(f => $(f).value = s[f]);
  $("showBadge").checked = s.showBadge;
}

$("save").onclick = async () => {
  const dwell = Math.max(3, parseInt($("dwellSeconds").value, 10) || DEFAULTS.dwellSeconds);
  await chrome.storage.sync.set({
    helperUrl: $("helperUrl").value.trim() || DEFAULTS.helperUrl,
    token: $("token").value.trim(),
    dwellSeconds: dwell,
    showBadge: $("showBadge").checked,
    blocklist: $("blocklist").value
  });
  say("Saved.");
};

$("test").onclick = async () => {
  await $("save").onclick();
  const h = await chrome.runtime.sendMessage({ type: "health" });
  if (h.status === 200) say(`Connected. Vault: ${h.body.vault}. Summaries: ${h.body.ai ? "on (" + h.body.model + ")" : "off, no API key"}.`);
  else if (h.status === 401) say("Helper is running but rejected the token.");
  else say(h.error || "Error " + h.status);
};

$("reset").onclick = () => { $("blocklist").value = DEFAULTS.blocklist; say("Blocklist reset, click Save to keep it."); };

load();
