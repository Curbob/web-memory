// Shared defaults for background, popup and options pages.
const DEFAULT_BLOCKLIST = [
  "# One entry per line. A plain domain also blocks its subdomains.",
  "# Use * as a wildcard, and add a path to block only part of a site (example.com/account).",
  "# Email",
  "mail.google.com", "outlook.live.com", "outlook.office.com", "outlook.office365.com",
  "mail.yahoo.com", "mail.proton.me", "fastmail.com", "icloud.com",
  "# Accounts and passwords",
  "accounts.google.com", "login.microsoftonline.com", "1password.com", "bitwarden.com", "lastpass.com",
  "# Money",
  "paypal.com", "venmo.com", "cash.app", "wise.com", "stripe.com", "coinbase.com",
  "chase.com", "bankofamerica.com", "wellsfargo.com", "capitalone.com", "citi.com",
  "usbank.com", "americanexpress.com", "discover.com", "schwab.com", "fidelity.com",
  "vanguard.com", "robinhood.com", "*bank*", "*credit*union*",
  "# Health and government",
  "mychart.*", "*.gov",
  "# Local and chat",
  "localhost", "127.0.0.1", "web.whatsapp.com", "messages.google.com", "discord.com/channels",
  "app.slack.com", "claude.ai", "chatgpt.com"
].join("\n");

const DEFAULTS = {
  helperUrl: "http://127.0.0.1:8765",
  token: "",
  dwellSeconds: 12,
  paused: false,
  showBadge: true,
  blocklist: DEFAULT_BLOCKLIST
};

function parseBlocklist(text) {
  return text.split("\n").map(l => l.trim().toLowerCase()).filter(l => l && !l.startsWith("#"));
}

function isBlocked(url, entries) {
  let u;
  try { u = new URL(url); } catch { return true; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return true;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const hostPath = host + u.pathname.toLowerCase();
  for (const entry of entries) {
    const target = entry.includes("/") ? hostPath : host;
    if (entry.includes("*")) {
      const re = new RegExp("^" + entry.split("*").map(s => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (entry.includes("/") ? "" : "$"));
      if (re.test(target)) return true;
    } else if (entry.includes("/")) {
      if (hostPath === entry || hostPath.startsWith(entry.replace(/\/$/, "") + "/")) return true;
    } else if (host === entry || host.endsWith("." + entry)) {
      return true;
    }
  }
  return false;
}
