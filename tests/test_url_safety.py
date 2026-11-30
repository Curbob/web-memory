"""Checks that helper and extension agree on URL safety. Needs node.
Run: helper/.venv/bin/python tests/test_url_safety.py"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "helper"))
import web_memory as wm  # noqa: E402

cases = json.loads((ROOT / "tests/url_safety.json").read_text())
js = (ROOT / "extension/defaults.js").read_text() + """
const c = JSON.parse(require('fs').readFileSync(0, 'utf8'));
console.log(JSON.stringify({ clean: c.clean.map(x => safeUrl(x[0])), signin: c.signin.map(isSignInPage), normal: c.normal.map(isSignInPage) }));
"""
out = json.loads(subprocess.run(["node", "-e", js], input=json.dumps(cases), text=True, capture_output=True, check=True).stdout)
bad = []
for i, (url, want) in enumerate(cases["clean"]):
    for who, got in (("helper", wm.clean_url(url)), ("extension", out["clean"][i])):
        if got != want:
            bad.append((who, url, got))
    if "abc" in wm.normalize_url(url):
        bad.append(("helper normalize", url, wm.normalize_url(url)))
for key, want in (("signin", True), ("normal", False)):
    for url, js_got in zip(cases[key], out[key]):
        for who, got in (("helper", wm.is_signin_page(url)), ("extension", js_got)):
            if got != want:
                bad.append((who, key, url))
for b in bad:
    print("FAIL", *b)
print("ok" if not bad else f"{len(bad)} failures")
sys.exit(bool(bad))
