#!/usr/bin/env python3
"""Keep the shared parts of every page in step.

- Copies the nav, footer and reading-page call to action from scripts/partials/ into every page,
  between the <!--name--> markers.
- Rebuilds the FAQPage JSON-LD from the FAQ people can see on the page.
- Refreshes ?v= on every shared CSS and JS file.

Run it after changing a partial, the CSS, the JS or a FAQ:

    python3 scripts/build.py
"""
import hashlib, html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PART = ROOT / "scripts/partials"
PAGES = ["index.html", "compare.html", "pricing.html", "cost-index.html", "security.html", "privacy.html"] + sorted(
    str(p.relative_to(ROOT)) for d in ("blog", "guides") for p in (ROOT / d).glob("*.html"))
ASSETS = ["assets/css/site.css", "assets/css/home.css", "assets/js/ember.js", "assets/js/site.js", "assets/js/home.js", "assets/js/calc.js", "assets/js/cost-index.js"]


def faq_ld(page):
    qs = re.findall(r"<details><summary>(.*?)</summary><p>(.*?)</p></details>", page, re.S)
    if not qs:
        return ""
    # "is coming." on the page reads better as a full sentence in search results
    soon = lambda s: re.sub(r'<span class="soon">coming</span>', "not built yet", s)
    strip = lambda s: html.unescape(re.sub(r"<[^>]+>", "", soon(s))).strip()
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in qs]}
    return '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>"


def put(page, name, content):
    pat = re.compile(rf"(<!--{name}-->).*?(<!--/{name}-->)", re.S)
    return pat.sub(lambda m: m.group(1) + "\n" + content.rstrip("\n") + "\n" + m.group(2), page)


SHOWN = ["R01", "R03", "R06", "R12", "R19", "R20"]


def run_data():
    """The six rows on the homepage, from the recorded run. Scores count all 20 requests."""
    cases = json.loads((ROOT / "assets/data/agent-20.json").read_text())["cases"]
    asks = json.loads((ROOT / "assets/data/agent-settings.json").read_text())["requests"]

    def right(case, side):
        calls = case[side]
        return (len(calls) == 1 and calls[0]["name"] == case["expected"]
                and all(calls[0]["arguments"].get(k) == v for k, v in case.get("arguments", {}).items()))

    rows = []
    for case in cases:
        if case["id"] in SHOWN:
            row = {"id": case["id"], "ask": asks[case["id"]].replace("'", "\u2019"),
                   "want": case["expected"] + ("(" + ", ".join(case["arguments"].values()) + ")" if "arguments" in case else "")}
            for side in ("current", "candidate"):
                row[side] = {"ok": right(case, side), "calls": case[side]}
            rows.append(row)
    doc = {"total": len(cases), "score": {s: sum(right(c, s) for c in cases) for s in ("current", "candidate")}, "rows": rows}
    return json.dumps(doc, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


parts = {n: (PART / f"{n}.html").read_text() for n in ("nav", "foot", "read-cta")}
vers = {a: hashlib.sha1((ROOT / a).read_bytes()).hexdigest()[:8] for a in ASSETS}

for name in PAGES:
    path = ROOT / name
    page = path.read_text()
    for n, content in parts.items():
        page = put(page, n, content)
    page = put(page, "faq-ld", faq_ld(page))
    if name == "index.html":
        page = re.sub(r'(<script type="application/json" id="run-data">).*?(</script>)',
                      lambda m: m.group(1) + run_data() + m.group(2), page, flags=re.S)
    for a, v in vers.items():
        page = re.sub(rf'(/{re.escape(a)})\?v=\w+', rf"\1?v={v}", page)
    path.write_text(page)
    print("built", name)
