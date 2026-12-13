/*
 * RajmanTech apps and games.
 *
 * To add a new app or game, copy one block below, paste it into the list and change the values.
 * The site builds the cards, filters and counts from this list automatically.
 *
 *   section     "apps" (default) or "gaming". Games appear under RajmanTech Gaming.
 *
 *   id          short unique name, no spaces (used in the page address, e.g. #app-scanip)
 *   name        app name shown on the card
 *   icon        path to a square icon (SVG or PNG) in assets/img/apps/
 *   platform    one or more of: "Android", "Web", "PC"   (these become the filter buttons)
 *   category    short label, e.g. "Networking", "Assistant", "Game"
 *   status      "Beta", "Available", "In development" or "Coming soon"
 *   summary     one or two sentences for the card
 *   features    a short list of bullet points
 *   screenshot  (optional) wide image shown on the card, in assets/img/shots/
 *   screenshots (apps) UI screenshots, phone or PC: list of { src, caption }. The card shows the
 *               first few side by side; "More info" shows them all.
 *   screenshots (games) list of { src, caption } shown in the game's gallery
 *   tagline     (games) one short line under the game's name
 *   models      (optional) 3D models shown in a viewer you can spin: list of { src, label, caption },
 *               .glb files in assets/models/
 *   about       (optional) paragraphs shown when a visitor opens the app for more info
 *   more        (optional) extra bullet points for the info view
 *   needs       (optional) one line on what the app needs to run
 *   builds      (games) development stages, oldest first: { date, title, points }
 *   buildings   (games) building renders for the game page: { src, name }
 *   demo        (optional) name of a working demo shown on the app's page: "surveymap" or "scanip"
 *               (assets/js/demos/<name>-demo.js)
 *   demoFrame   (optional) page of the real app to show as the demo instead, in a walled-off frame
 *               (SurveyMap: surveymap/demo.html). The drawn demo is used where the frame can't run.
 *   video       (optional) YouTube video: { id, title } shown on the app's or game's page
 *   links       (optional) buttons: { label, url, primary }. Without a primary link the card
 *               shows "Ask about early access" first.
 *   featured    (optional) true to show the app larger at the top of the list
 */
window.APPS = [
  {
    id: "scanip",
    name: "ScanIP",
    icon: "assets/img/apps/scanip.svg",
    platform: ["Android"],
    category: "Networking",
    status: "Beta",
    summary:
      "A network scanner for Android. Sweep your Wi-Fi or Ethernet subnet and see every device, with names, manufacturer, MAC and running services.",
    features: [
      "Finds firewalled devices that ignore ping",
      "Names from DNS, NetBIOS, mDNS and UPnP",
      "SNMP, VLAN discovery and a zoomable network map",
      "Port scan, Wake-on-LAN and CSV export"
    ],
    about: [
      "ScanIP works like a desktop IP scanner, in your pocket. It reads the range from your Wi-Fi or Ethernet connection, or takes ranges you type in, and sweeps up to 4,096 addresses.",
      "Devices that ignore ping, like Windows PCs on a public network, are still found and tagged as firewalled. With SNMP it reads switches and routers too, and draws a map of which device is plugged into which port."
    ],
    more: [
      "Device names from reverse DNS, NetBIOS, mDNS/Bonjour and UPnP",
      "Manufacturer from the MAC address, with private MACs labelled",
      "HTTP, SSH, RDP, SMB, VNC and other service badges, plus a 70-port scan",
      "Find VLANs and scan several subnets at once",
      "SNMP v1/v2c: interfaces, ARP and MAC tables, LLDP neighbours",
      "Open a device's web page, Wake-on-LAN, ping again, share as CSV"
    ],
    screenshots: [
      { src: "assets/img/shots/apps/scanip-devices.jpg", caption: "Scanning: your network's details, then every device as it's found, with vendor and services" },
      { src: "assets/img/shots/apps/scanip-networks.jpg", caption: "Networks: add subnets and VLANs to scan, and switch on SNMP for managed switches" }
    ],
    demo: "scanip",
    needs: "An Android phone on the network you want to scan. No root needed.",
    links: [
      { label: "Source on GitHub", url: "https://github.com/rajmancode/ScanIP" }
    ],
    featured: true
  },
  {
    id: "surveymap",
    name: "SurveyMap",
    icon: "assets/img/apps/surveymap.svg",
    platform: ["Web", "Android"],
    category: "Site surveys",
    status: "Beta",
    summary:
      "Map site hardware on live satellite imagery: CCTV, wireless links, switches and access points, with devices and IPs on every pin.",
    features: [
      "Pins with device lists, IPs and notes",
      "Links: wireless, Ethernet, fibre",
      "Several sites, backups and CSV export",
      "Installs as an app on phone or PC"
    ],
    about: [
      "SurveyMap is for site surveys: drop a pin on live satellite imagery wherever there's hardware, list what's there, and draw how it all connects.",
      "Each pin holds its devices with type, IP address and notes. Links show how sites talk to each other, by wireless bridge, Ethernet or fibre, with a key that builds itself. Your sites stay on your own device, with backups you can move between phone and PC."
    ],
    more: [
      "Search for an address or place to jump straight to a site",
      "Device types for CCTV, NVRs, switches, access points and bridges, plus your own",
      "Link types: Ubiquiti M5, Ruijie, other wireless, Ethernet, fibre, unconfirmed",
      "Copy a site as text, export CSV, or save a full backup",
      "Dark and light themes",
      "Works in the browser or as an Android app"
    ],
    screenshots: [
      { src: "assets/img/shots/apps/surveymap-map.jpg", caption: "A real survey: pins, wireless and cable links, and a marked building (client details blurred)" },
      { src: "assets/img/shots/apps/surveymap-pins.jpg", caption: "Each location lists its devices, with type, IP, status, notes, photos and files" },
      { src: "assets/img/shots/apps/surveymap-data.jpg", caption: "Data: create a site report, copy the list, export CSV or back up (client details blurred)" },
      { src: "assets/img/shots/apps/surveymap-report.jpg", caption: "The site report: totals, the site map and a hardware register, ready to print or save as PDF" },
      { src: "assets/img/shots/apps/surveymap-help.jpg", caption: "Built-in help for pins, devices, links, zones, floors and keyboard shortcuts" },
      { src: "assets/img/shots/apps/surveymap-settings.jpg", caption: "Settings: pin sizes, your logo on reports, and device categories you can extend" }
    ],
    video: { id: "6RmTOGPRb7U", title: "SurveyMap: how it works" },
    demo: "surveymap",
    demoFrame: "surveymap/demo.html",
    needs: "A web browser on phone or PC, or the Android app.",
    links: [
      { label: "Open SurveyMap on the web", url: "https://rajmancode.github.io/Website_RajmanTech/surveymap/" }
    ]
  },
  {
    id: "scanmesh",
    name: "ScanMesh",
    icon: "assets/img/apps/scanmesh.svg",
    platform: ["Android"],
    category: "3D scanning",
    status: "Beta",
    summary:
      "Turns your phone camera into a 3D scanner. Walk around a site and a coloured 3D model builds live over the camera view.",
    features: [
      "Live, coloured mesh with ARCore depth",
      "Tap two points to measure distances",
      "Export GLB, PLY or OBJ for Blender, MeshLab or CAD",
      "Import models from other scanners"
    ],
    about: [
      "ScanMesh builds a 3D model of a room or site as you walk around it. The mesh grows over the camera view, coloured from what the camera sees, so you can tell straight away what's been covered.",
      "When you're done, measure between any two points, then export the model for Blender, MeshLab, CloudCompare or CAD. The scans above were made with it."
    ],
    more: [
      "Three detail levels: fine for objects, standard for rooms, large for buildings and outdoors",
      "Pause, resume or reset at any time",
      "Distances split into horizontal and vertical parts",
      "Colour kept in GLB, PLY and OBJ exports, in metres with Y up",
      "Every scan saved on the phone to open again later"
    ],
    needs: "An Android 8+ phone with ARCore Depth support. Phones with a ToF sensor give the best results.",
    // Example scans: add exported .glb files to assets/models/ and list them here.
    // e.g. { src: "assets/models/office.glb", label: "Office", caption: "A small office, scanned in 2 minutes" }
    models: [
      { src: "assets/models/scan-20-nov-2026-1020.glb", label: "Scan 1", caption: "Scanned with ScanMesh, 20 Nov 2026, 10:20" },
      { src: "assets/models/scan-20-nov-2026-1132.glb", label: "Scan 2", caption: "Scanned with ScanMesh, 20 Nov 2026, 11:32" },
      { src: "assets/models/scan-20-nov-2026-1416.glb", label: "Scan 3", caption: "Scanned with ScanMesh, 20 Nov 2026, 14:16" }
    ],
    links: [
      { label: "Source on GitHub", url: "https://github.com/rajmancode/CameraMapper3D" }
    ]
  },
  {
    id: "samassist",
    name: "SamAssist",
    icon: "assets/img/apps/samassist.svg",
    platform: ["Android"],
    category: "Assistant",
    status: "Beta",
    summary:
      "A private voice assistant that runs entirely on your phone. Say “Sam”, and it reads the screen and controls the phone for you.",
    features: [
      "Offline speech recognition",
      "On-device AI that does multi-step tasks",
      "Asks before sending, paying or deleting",
      "Open apps, tap, scroll, play music, set timers"
    ],
    about: [
      "SamAssist is a voice assistant that keeps everything on your phone. Speech is recognised offline, simple commands run instantly, and anything else goes to Google's Gemma 4 AI running on the phone itself.",
      "Sam reads the screen and works through a task step by step: \u201cmessage Mum on WhatsApp saying I'm on my way\u201d. It always asks out loud before sending, paying, buying, deleting or calling."
    ],
    more: [
      "Ask in your own words, and follow up with \u201cno, the other one\u201d",
      "Ask questions about what's on screen",
      "\u201cShow numbers\u201d to tap anything by number",
      "Media, volume, torch, timers, screenshots and swipes by voice",
      "Reads the screen aloud",
      "\u201cSam, stop\u201d cancels at any time"
    ],
    screenshots: [
      { src: "assets/img/shots/apps/samassist-home.jpg", caption: "Home: tap to start Sam, or type a request" },
      { src: "assets/img/shots/apps/samassist-commands.jpg", caption: "What you can say, from simple commands to requests in your own words" },
      { src: "assets/img/shots/apps/samassist-ai.jpg", caption: "The AI brain: pick Gemma 4 E2B or the smarter E4B, downloaded once over Wi-Fi" },
      { src: "assets/img/shots/apps/samassist-voice.jpg", caption: "Sam's voice: choose the voice, speed and pitch" }
    ],
    needs: "A 64-bit Android 8+ phone. 8 GB of RAM recommended for the AI, which is a one-time 2.6 GB download over Wi-Fi.",
    links: [
      { label: "Source on GitHub", url: "https://github.com/rajmancode/SamAssist" }
    ]
  },
  {
    id: "logiheim",
    section: "gaming",
    name: "Logiheim",
    icon: "assets/img/apps/logiheim.svg",
    platform: ["PC"],
    category: "Strategy game",
    status: "Beta",
    tagline: "Raise a clan. Settle the north.",
    video: { id: "NBzf2JWQQHU", title: "Logiheim: early days" },
    summary:
      "A Norse settlement and strategy game on a hex map. Land your clan on a wild northern coast, raise a hall and longhouses, and watch your town live and work in real time.",
    features: [
      "Realistic hex terrain with carved rivers, coasts and sea",
      "A living town: villagers at their trades, goods, day and night",
      "Mead halls, a Hof, a smithy, farms, jetties and working boats",
      "Wonders built in stages across seven hexes",
      "Design your chieftain's banner, colours and charge",
      "Weather, caves to explore and borders that grow"
    ],
    about: [
      "Logiheim is a Norse settlement game on a hex map. Land your clan on a wild northern coast and build a town that lives and works in real time: villagers at their trades, boats on the water, smoke from the hall, and the sound of every axe and hammer.",
      "The land is real terrain with carved rivers, beaches, cliffs and a moving sea. Your borders grow with your influence, and a grown town can raise one of four great wonders."
    ],
    more: [
      "Production chains from timber and ore to ale, jewellery and finery",
      "Neighbouring buildings boost each other, and you can see why",
      "A full in-game guide, set like a book",
      "Creative mode with free, instant building"
    ],
    needs: "A Windows PC.",
    // Development stages, oldest first. The last one is the newest build.
    builds: [
      {
        date: "19 Nov 2026", title: "The first map",
        points: [
          "Terrain from Gaea turned into stepped 3D hexes in Godot 4",
          "Rivers routed over the real ground, sized by how much land drains into them, with lakes",
          "Swaying trees, drifting clouds and weather",
          "A soft-stepped landscape with textured ground and a sea"
        ]
      },
      {
        date: "20\u201321 Nov 2026", title: "A wild northern land",
        points: [
          "Norse resources and animals with real anatomy, fur and animations",
          "Fjords, waterfalls, winding river valleys and a volcano with basalt fields",
          "36 photo-scanned ground textures, picked for each spot by slope, height and moisture",
          "Caves to explore, a trail network with bridges, and a 3D sea with surf"
        ]
      },
      {
        date: "22 Nov 2026", title: "Coasts and rivers",
        points: [
          "Estuaries and river mouths that blend into the sea",
          "Caves set into the hillside under rock knolls",
          "Rivers that meet lakes properly, and trails that follow the ground"
        ]
      },
      {
        date: "27 Nov 2026", title: "Landfall",
        points: [
          "A loading screen of burning chart pages and a gilded title",
          "Choose where your clan lands",
          "The first settlements: buildings, territory, and construction you can watch"
        ]
      },
      {
        date: "28 Nov 2026", title: "The town comes alive",
        points: [
          "A full economy: 38 buildings and 39 goods, with tools, wants and contentment",
          "Buildings in real geometry: boards, laid stone, thatch and shingles",
          "Villagers sculpted, rigged and dressed for their trades",
          "Torches, forges and hearths, with windows that glow after dark",
          "Roads, bridges, clan emblems and flags",
          "Sound effects, ambience and six pieces of Norse music",
          "Lore and research trees"
        ]
      },
      {
        date: "29 Nov 2026", title: "Wonders and the guide",
        points: [
          "A title screen over a living settlement, with a banner and chieftain editor",
          "Improved and Grand upgrades for buildings",
          "Working boats, jetties, river fish and leaping salmon",
          "Borders that grow with your influence",
          "Four wonders that rise in stages across seven hexes",
          "An in-game guide set like a book, a graphics menu and Creative mode"
        ]
      },
      {
        date: "30 Nov 2026", title: "Three peoples",
        points: [
          "Graphics overhaul: cobbled roads, villagers in every trade, trees and seasons",
          "Unique upgrades, stores and neighbour dressing for every building",
          "Three peoples to play, each with its own chieftain"
        ]
      }
    ],
    // Renders of the game's own building models.
    buildings: [
      { src: "assets/img/logiheim/buildings/longhouse.webp", name: "Longhouse" },
      { src: "assets/img/logiheim/buildings/town_hall.webp", name: "Town hall" },
      { src: "assets/img/logiheim/buildings/hof.webp", name: "Hof" },
      { src: "assets/img/logiheim/buildings/smithy.webp", name: "Smithy" },
      { src: "assets/img/logiheim/buildings/brewery.webp", name: "Brewery" },
      { src: "assets/img/logiheim/buildings/jetty.webp", name: "Jetty" },
      { src: "assets/img/logiheim/buildings/shipyard.webp", name: "Shipyard" },
      { src: "assets/img/logiheim/buildings/watchtower.webp", name: "Watchtower" },
      { src: "assets/img/logiheim/buildings/trading_post.webp", name: "Trading post" },
      { src: "assets/img/logiheim/buildings/valholl.webp", name: "Valh\u00f6ll (wonder)" },
      { src: "assets/img/logiheim/buildings/yggdrasil.webp", name: "Yggdrasil's Grove (wonder)" },
      { src: "assets/img/logiheim/buildings/thing_mound.webp", name: "The Thing Mound (wonder)" }
    ],
    screenshots: [
      { src: "assets/img/shots/logiheim-town.jpg", caption: "Newest build: a clan's town on the shore, with longhouses, the Hof, cobbled roads and fishing grounds" },
      { src: "assets/img/shots/logiheim-chieftain.jpg", caption: "Newest build: Ragnhild the Shield-Maiden of the Wolf Clans plants her banner" },
      { src: "assets/img/shots/logiheim-island.jpg", caption: "Early build: beaches, forests and a river in its carved channel" },
      { src: "assets/img/shots/logiheim-first-project.jpg", caption: "Early build: grassland, rock and rivers on soft hex terraces" }
    ],
    links: []
  }
];
