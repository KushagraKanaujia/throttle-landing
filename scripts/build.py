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
ASSETS = ["assets/css/site.css", "assets/js/ember.js", "assets/js/site.js", "assets/js/calc.js", "assets/js/cost-index.js",
          "assets/js/try-rule.js", "assets/js/rehearse.js", "assets/data/rehearse-demo.json"]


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


parts = {n: (PART / f"{n}.html").read_text() for n in ("nav", "foot", "read-cta")}
vers = {a: hashlib.sha1((ROOT / a).read_bytes()).hexdigest()[:8] for a in ASSETS}

for name in PAGES:
    path = ROOT / name
    page = path.read_text()
    for n, content in parts.items():
        page = put(page, n, content)
    page = put(page, "faq-ld", faq_ld(page))
    for a, v in vers.items():
        page = re.sub(rf'(/{re.escape(a)})\?v=\w+', rf"\1?v={v}", page)
    path.write_text(page)
    print("built", name)
