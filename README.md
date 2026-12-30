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

## babariq stats (Beyond All Reason AI)

`bar-ai/` is a separate page with babariq's record against human players: rating over time, win % and expected win %, maps, versions with what changed, every player's current and expected rating, and recent games. It's linked from the Gaming section on the home page and from the Gaming page.

The page works everything out from three files in `bar-ai/data/`:

| File | What |
|---|---|
| `games.json` | Every game babariq played against humans (written by the updater) |
| `versions.json` | Each babariq version, when it was first played, and your notes on what changed |
| `config.json` | The AI's name as it appears in games (`aiNames`), the page title and extra replay folders |

The data in there now is **sample data**, marked on the page. The first real import replaces it.

### Updating it every day

The updater reads Beyond All Reason's replay files (`.sdfz`) on the PC that hosts the games, finds the ones where babariq played against humans, and adds any new ones. It reads the map, the players and their ratings, the winner, and babariq's version straight from each replay. It needs only Python 3, with nothing extra to install.

```bash
py tools/bar-ai/update.py
```

- It looks in the usual BAR replay folders. If yours is elsewhere, add it to `demoFolders` in `config.json`, or pass `--demos "D:/Games/Beyond-All-Reason/data/demos"`.
- `--version-note "Better anti-air"` adds a note to the newest version's changelog. You can also edit `versions.json` by hand.
- `--dry-run` shows what would be added without changing anything.
- `--git` commits and pushes the new data, so the website picks it up.

The version comes from babariq's own version setting (the `version` in its AI info), so give each release a new version number and it's tracked automatically.

To run it daily on Windows, create a task in Task Scheduler that runs `py C:\path\to\Website_RajmanTech\tools\bar-ai\update.py --git`. On Linux, add a cron line:

```
30 6 * * * cd /path/to/Website_RajmanTech && python3 tools/bar-ai/update.py --git
```
