"""Copy SurveyMap into the website and add the website's two extras.

    python3 surveymap-web/build.py <path to SurveyMap's surveymap folder>

e.g. python3 surveymap-web/build.py ../Site-Topology-Creator/surveymap

Writes the website's surveymap/ folder:
  index.html  SurveyMap as it is, plus open.js (inlined) so the website copy opens without the login screen
  demo.html   SurveyMap with demo-site.js and demo-shim.js (inlined): the made-up sample site, walled off from real data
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

app = open(os.path.join(src, "index.html"), encoding="utf-8").read()
anchor = '<meta charset="utf-8">'
if app.count(anchor) < 1:
    sys.exit("Couldn't find " + anchor + " in SurveyMap's index.html")

def inject(scripts):
    # The scripts go inside the page, not as separate files: a sandboxed frame opened from disk
    # (the website export) isn't allowed to load other local files.
    tags = ""
    for name in scripts:
        code = open(os.path.join(here, name), encoding="utf-8").read().replace("</", "<\\/")
        tags += "\n<script>/* %s */\n%s</script>" % (name, code)
    return app.replace(anchor, anchor + tags, 1)

# Also keep the scripts as files: browsers may hold an older demo.html (cached up to 10 minutes on
# GitHub Pages) that still loads them by name.
for f in ("open.js", "demo-shim.js", "demo-site.js"):
    shutil.copy(os.path.join(here, f), os.path.join(out, f))

open(os.path.join(out, "index.html"), "w", encoding="utf-8").write(inject(["open.js"]))
demo = inject(["demo-site.js", "demo-shim.js"]).replace("<title>SurveyMap", "<title>SurveyMap demo", 1)
open(os.path.join(out, "demo.html"), "w", encoding="utf-8").write(demo)
print("Wrote", out)
