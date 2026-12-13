"""Copy SurveyMap into the website and add the website's two extras.

    python3 surveymap-web/build.py <path to SurveyMap's surveymap folder>

e.g. python3 surveymap-web/build.py ../Site-Topology-Creator/surveymap

Writes the website's surveymap/ folder:
  index.html  SurveyMap as it is, plus open.js so the website copy opens without the login screen
  demo.html   SurveyMap with demo-site.js and demo-shim.js: the made-up sample site, walled off from real data
Your SurveyMap repo is not changed.
"""
import os, shutil, sys

here = os.path.dirname(os.path.abspath(__file__))
src = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else sys.exit(__doc__)
out = os.path.join(os.path.dirname(here), "surveymap")
if not os.path.isfile(os.path.join(src, "index.html")):
    sys.exit("No index.html in " + src)

if os.path.isdir(out):
    shutil.rmtree(out)
shutil.copytree(src, out)
for f in ("open.js", "demo-shim.js", "demo-site.js"):
    shutil.copy(os.path.join(here, f), os.path.join(out, f))

app = open(os.path.join(src, "index.html"), encoding="utf-8").read()
anchor = '<meta charset="utf-8">'
if app.count(anchor) < 1:
    sys.exit("Couldn't find " + anchor + " in SurveyMap's index.html")

def inject(scripts):
    tags = "".join('\n<script src="%s"></script>' % s for s in scripts)
    return app.replace(anchor, anchor + tags, 1)

open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(inject(["open.js"]))
demo = inject(["demo-site.js", "demo-shim.js"]).replace("<title>SurveyMap", "<title>SurveyMap demo", 1)
open(os.path.join(out, "demo.html"), "w", encoding="utf-8").write(demo)
print("Wrote", out)
