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
  "app.slack.com", "claude.ai", "chatgpt.com",
  "# Developer consoles and account pages",
  "console.cloud.google.com", "console.aws.amazon.com", "portal.azure.com",
  "platform.claude.com", "console.anthropic.com", "app.snyk.io",
  "npmjs.com/login", "npmjs.com/settings", "npmjs.com/escalate", "vercel.com/login",
  "github.com/settings", "namecheap.com/twofa", "ap.www.namecheap.com",
  "dreamina.capcut.com/ai-tool/cli-auth-os", "higgsfield.ai/me"
].join("\n");

const DEFAULTS = {
  helperUrl: "http://127.0.0.1:8765",
  token: "",
  dwellSeconds: 12,
  paused: false,
  showBadge: true,
  blocklist: DEFAULT_BLOCKLIST
};

// Keep these rules the same as in helper/web_memory.py. tests/test_url_safety.py compares them.
const SECRET_PARAMS = /^(?:code|state|nonce|user_?code|device_?code|auth_?code|otp|ticket|password|passwd|pwd|secret|client_?secret|jwt|sid|session|session_?id|api_?key|access_?key|auth|signature|sig|assertion|samlresponse|samlrequest|relaystate|x-amz-.*|.*token)$/i;
const SECRET_VALUE = /eyJ[\w-]{10,}\.[\w-]{10,}|[?&#](?:code|user_code|[\w-]*token)=/i;
const SIGNIN_HOST = /^(?:login|signin|sign-in|auth|accounts|sso)\./;
const DOCS_HOST = /^(?:docs?|developers?|help|support)\./;
const SIGNIN_PATH = /^\/(?:(?:[a-z]{2}(?:-[a-z]{2})?|users?|accounts?|auth|sessions?|app|id)\/)?(?:login|log-in|log_in|logout|signin|sign-in|sign_in|signout|oauth|oauth2|authorize|sso|saml|mfa|escalate|webauthn|passkeys?|magic-link)(?:\.\w+)?(?:\/|$)|\/(?:2fa|twofa|two-factor|two_factor|reset-password|password-reset|forgot-password|verify-email|cli-auth.*)(?:\.\w+)?(?:\/|$)/i;

// Sign-in, 2FA and similar pages, which are never logged.
function isSignInPage(url) {
  let u;
  try { u = new URL(url); } catch { return true; }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (DOCS_HOST.test(host)) return false;
  return SIGNIN_HOST.test(host) || SIGNIN_PATH.test(u.pathname);
}

// The URL without #fragment, user:password and query parameters that look like secrets.
function safeUrl(url) {
  const u = new URL(url);
  u.hash = ""; u.username = ""; u.password = "";
  const drop = [...u.searchParams].filter(([k, v]) => SECRET_PARAMS.test(k) || SECRET_VALUE.test(v)).map(([k]) => k);
  drop.forEach(k => u.searchParams.delete(k));
  return u.href;
}

function parseBlocklist(text) {
  return text.split("\n").map(l => l.trim().toLowerCase()).filter(l => l && !l.startsWith("#"));
}

function isBlocked(url, entries) {
  let u;
  try { u = new URL(url); } catch { return true; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return true;
  if (isSignInPage(url)) return true;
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
