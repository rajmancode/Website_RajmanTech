# RajmanTech website

The RajmanTech site: the apps, services, about and contact. Plain HTML, CSS and JavaScript, with no build step.

## Preview it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add a new app or game

1. Put a square icon (SVG or PNG) in `assets/img/apps/`. Optional: screenshots in `assets/img/shots/`.
2. Open `assets/js/apps.js`, copy one block, paste it into the list and change the values.
   - Apps go in the Apps section.
   - Add `section: "gaming"` and the game appears under **RajmanTech Gaming**, with its screenshot gallery (copy the Logiheim block).

The cards, platform filters, counts and the contact form's topic list update by themselves. A new platform name (for example `"iOS"`) becomes a new filter button.

All apps are marked `status: "Beta"` for now. When one is ready, change it to `"Available"`.

## Logos

| File | What |
|---|---|
| `assets/img/brand/rajmantech-mark.svg` | RajmanTech mark |
| `assets/img/brand/rajmantech-gaming-mark.svg` | RajmanTech Gaming mark (ember-gold version of the R mark) |
| `assets/img/brand/logiheim-logo.svg` | Logiheim logo: a Norse longhouse with crossed gable boards and the hearth fire of Logi in the doorway |

## Change contact details

Edit `assets/js/site-config.js`. Leave a value as `""` to hide it.

## Files

| Path | What |
|---|---|
| `index.html` | The page |
| `assets/css/style.css` | Styles (RajmanTech colours are at the top) |
| `assets/js/apps.js` | The app list |
| `assets/js/site-config.js` | Contact details and links |
| `assets/js/main.js` | Builds the cards, filters and contact section |
| `assets/img/` | Logo, app icons, screenshots |

## Self-hosting

The site is plain static files, so any web server can serve it: no database, no build step, nothing to install. Copy the repository's files (everything except `.git`) into the server's web root.

Example with nginx:

```nginx
server {
    listen 80;
    server_name rajmantech.example;    # your domain
    root /var/www/rajmantech;          # where you copied the files
    index index.html;

    location ~* \.(css|js|svg|jpg|png)$ { expires 7d; }
}
```

Apache, Caddy or IIS work the same way: point the site's root folder at these files. Add HTTPS (for example with Let's Encrypt) once the domain is set up.

The page loads its fonts from Google Fonts. To serve everything from your own server, download the fonts and point the `<link>` in `index.html` at your copies; the site falls back to system fonts if they're missing.

## Hosting (GitHub Pages)

The site is meant to be served by GitHub Pages at https://rajmancode.github.io/Website_RajmanTech/.
To turn it on: make the repo public, then **Settings > Pages > Deploy from a branch**, pick the
default branch and `/ (root)`.

Also served from here:

| Path | What |
|---|---|
| `surveymap/` | SurveyMap for the website, built from `Site-Topology-Creator/surveymap/` (SurveyMap 1.15) by `surveymap-web/build.py`: `index.html` is your app, opening without the login screen; `demo.html` is the demo, your app running the made-up sample site from `surveymap-web/demo-site.js`, walled off from real data. Holds no site data. After SurveyMap changes, run `python3 surveymap-web/build.py <path to Site-Topology-Creator/surveymap>`. |
| `assets/models/` | ScanMesh example models (.glb), listed under `models` in `apps.js`. |

App downloads are private for now: there are no APKs in this repo, and the app cards show
"Ask about early access" instead. ScanIP, SamAssist and ScanMesh APKs are built by GitHub Actions
in their own repos as **draft** releases, which only repo collaborators can see. To offer a public
download later, publish a release on GitHub and add
`{ label: "Download APK", url: "https://github.com/rajmancode/<Repo>/releases/latest/download/<App>.apk", primary: true }`
to that app's `links` in `apps.js`.

Clicking a card opens the app's own page, `app.html#<id>` (built from `about`, `more`, `needs`, `screenshots` and `models` in `apps.js`).

## Barbariq stats (Beyond All Reason AI)

`bar-ai/` is a separate page with Barbariq's record against people: its rating over time, win % and expected win %, its record against the Barbarian AI, maps, every version with its changelog, everyone who has played it with their current and expected rating, and recent games. It's linked from the Gaming section on the home page and from the Gaming page.

The page works everything out from three files in `bar-ai/data/`:

| File | What |
|---|---|
| `games.json` | Every match, written by the two scripts below |
| `versions.json` | Barbariq's changelog, copied from QarbarianAI's `versions.json` |
| `bonus_ratings.json` | What Barbariq is worth at each bonus, in all and per map, from QarbarianAI (shown in "What Barbariq is worth at each bonus") |
| `config.json` | The AI's names as they appear in games (`aiNames`), the page title, extra replay folders, and the 5-minute rule |

Counted games follow the QarbarianAI rules: a match needs a winner and at least 5 minutes of game time. Matches against the Barbarian AI are shown for comparison but kept out of the ratings and the player table.

### Updating it

**Every day.** Run `python E:/QarbarianAI/tools/match_data.py`, then copy its matches, ratings, versions and changelog into the website and push:

```bash
py tools/bar-ai/import_match_data.py "E:/QarbarianAI/<folder>/matches.json"
git add bar-ai/data && git commit -m "Barbariq stats" && git push
```

If `matches.json` has a `bonus` per match (the % Barbariq was set to in the lobby), the page shows it for every game and adds a "By setting" table. A new Barbariq release goes through `python E:/QarbarianAI/tools/release.py 0.13.0 "What changed."`; the next import brings the new version and its note to the page. Versions marked ≈ on the page were worked out from the install date (games in server rooms don't record the AI's version).

**From the replays instead (optional).** `tools/bar-ai/update.py` reads the replay files (`.sdfz`) in `%LOCALAPPDATA%/Programs/Beyond-All-Reason/data/demos` and takes the map, every player's rating, Barbariq's version, the winner and the length straight from each replay. A game already imported from `matches.json` is replaced by the fuller one from its replay. It needs only Python 3.

```bash
py tools/bar-ai/update.py --git
```

- `--version-note "Better anti-air"` adds a note to the newest version. You can also edit `versions.json` by hand.
- `--dry-run` shows what would be added without changing anything.
- `--git` commits and pushes the new data, so the website picks it up.
- If the replays are elsewhere, add the folder to `demoFolders` in `config.json` or pass `--demos "D:/path/to/demos"`.

The version comes from the `version` in Barbariq's AI info, so give each release a new version number and it's tracked automatically.

To run it daily on Windows, create a task in Task Scheduler that runs `py C:\path\to\Website_RajmanTech\tools\bar-ai\update.py --git`.

### Lane editor

`bar-ai/lanes.html` shows the Barbariq lane editor (how the bots lane on 36 maps) inside the site's header; the editor itself is the folder `bar-ai/lane-editor/`, copied unchanged from QarbarianAI. It needs no server program: visitors' drawings stay in their own browser. To bring it up to date, run `python E:/QarbarianAI/tools/website_editor.py`, then replace `bar-ai/lane-editor/` with the new `lane-editor` folder (keep the folder name) and push.

### Names on the page

The page lists the in-game names of people who played Barbariq, as the owner asked, but no rank, country, account or chat. Replays are never copied to the website. If somebody doesn't want to be listed, remove their name from `games.json` (or replace it with "Player") and it disappears from the page.
