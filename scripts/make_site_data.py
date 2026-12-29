"""Write the trimmed demo data for the homepage "try a rule" box.
Run from anywhere: python3 make_site_data.py ENGINE_SRC OUT.json"""
import json, sys
sys.path.insert(0, sys.argv[1])
from throttle.own import rehearse as R
from throttle.own.rehearse_page import _embed, DEMO_TRIES
text = R.DEMO.read_text()
actions = R.window(R.load(text), None)
doc = R.rehearse(actions, list(R.DEMO_RULES), source={"name": "rehearse_demo.json", "sha256": R._sha(text.encode())}, version="site")
doc["demo"] = True
D = json.loads(_embed(doc, actions, True, DEMO_TRIES))
# Trim: only what the box needs. Arguments are kept only where a rule could test them (reason, weeks).
keep = {"reason", "weeks"}
reqs = []
for r in D["rows"]:
    args = r[10] or {}
    r[10] = {k: v for k, v in args.items() if k in keep}
    if r[9] is not None:
        if r[9] not in reqs: reqs.append(r[9])
        r[9] = reqs.index(r[9])
D["requests"] = reqs  # request texts, once each; rows point at them
D.pop("dayLabels", None)
D["note"] = "Made-up demo data: 1,558 invented actions of a meal-kit support agent. Not a result."
out = json.dumps(D, ensure_ascii=False, separators=(",", ":"))
open(sys.argv[2], "w").write(out)
print(len(out), "bytes", len(D["rows"]), "rows", D["tools"], D["agents"], D["outcomes"])
print("arg keys", sorted({k for r in json.loads(_embed(doc, actions, True, DEMO_TRIES))["rows"] for k in (r[10] or {})}))
