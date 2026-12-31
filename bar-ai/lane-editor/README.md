# Barbariq lane editor, for a website

A page that shows how the Barbariq bots lane on 36 maps of Beyond All Reason, and lets visitors draw their own lanes. Plain HTML and JavaScript: no build step, no server program, no
account, no key. Copy this whole folder into the public files of the site and it runs.

| File | What it is |
|---|---|
| `index.html` | the page, with its style and script inside |
| `maps.json` | the 36 maps: size, start positions, metal spots, vents, and the lanes and picks the bots use |
| `img/<slug>.jpg` | the background of each map |

It has to come from a web server (`https://` or `http://localhost`). Opened as a file by double click it cannot load `maps.json`.

## Put it on a site

**As a page of its own:** put the folder at `/lane-editor/` and link to it. In Next.js, Vite, Astro, SvelteKit and the like that is `public/lane-editor/` (SvelteKit: `static/`), the link is
`/lane-editor/index.html`.

**Inside another page:**

    <iframe src="/lane-editor/index.html" title="Barbariq lane editor" style="width:100%;height:900px;border:0" allow="clipboard-write"></iframe>

A frame keeps its style apart from that of the site. Below 900 pixels of width the page changes to one column, give the frame more height there.
If the site sends a Content-Security-Policy, it needs: inline scripts and styles for this page, and `fonts.googleapis.com` and `fonts.gstatic.com` for its font. Without the font the page works too: delete the
line with `fonts.googleapis.com` in `index.html` if no visitor should contact Google.

**Straight to one map:** `/lane-editor/index.html?map=otago-1-43&team=2`. The slugs are in `maps.json`.

## What visitors draw

Every change is kept in the browser of that visitor only (`localStorage`, one entry `lanes:<slug>` per map). Nobody else sees it and nothing is sent anywhere. "Copy this map as text" gives them their drawing.

To collect drawings, embed the page as a frame of the same site and listen. It tells the page around it about each change:

    addEventListener('message', e => {
      if (e.origin !== location.origin || e.data?.type !== 'barbariq-lanes') return
      const {slug, map, drawing} = e.data   // drawing: {lanes, mex, geo, note}
      // send it to your own server here, a second after the last change
    })

Check on the server what comes in (size, known slug, numbers inside the map) and treat `note` as plain text: it is typed by visitors. To show a kept drawing, write it to `localStorage` as
`lanes:<slug>` (JSON of `drawing`) before the frame loads.

## The format

`maps.json` is a list: `slug`, `name`, `w`, `h` (size of the map), `starts` (16 times `x`, `z`, `role`: F front, T tech, A air; 0 to 7 are team 1, 8 to 15 team 2), `metal` and `geo` (all spots and vents),
`lanes`, `picks`, `ventPicks`. Places are text: `"x,z x,z"`, in units of the game, from the top left corner.

- a lane: `start`, `end` (-1: none), `kind` (`main` or `extra`), `pts` (its points). Two opponents share a main lane.
- `picks` (`mex` in a drawing): per start the metal spots it takes, the first one first. `ventPicks` (`geo`): the same for vents, a `!` behind one: the special plant at T2.

## Bring it up to date

    python E:/QarbarianAI/tools/website_editor.py

makes this folder and `website/lane-editor.zip` again from the newest drawings. Then copy it to the site. The page is changed in `E:/QarbarianAI/matches/lane-editor/index.html`, not here.
