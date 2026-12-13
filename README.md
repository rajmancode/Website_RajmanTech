# RajmanTech website

The RajmanTech site: the apps, services, about and contact. Plain HTML, CSS and JavaScript, with no build step.

## Preview it

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Add a new app

1. Put a square icon (SVG or PNG) in `assets/img/apps/`. Optional: a wide screenshot in `assets/img/shots/`.
2. Open `assets/js/apps.js`, copy one app block, paste it into the list and change the values.

The cards, platform filters, counts and the contact form's topic list update by themselves. A new platform name (for example `"iOS"`) becomes a new filter button.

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

## Hosting

Any static host works: GitHub Pages, Netlify or Cloudflare Pages. Serve the repository root.
