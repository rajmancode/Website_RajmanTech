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
 *   screenshots (games) list of { src, caption } shown in the game's gallery
 *   tagline     (games) one short line under the game's name
 *   models      (optional) 3D models shown in a viewer you can spin: list of { src, label, caption },
 *               .glb files in assets/models/
 *   links       (optional) buttons: { label, url, primary }. Leave empty for private apps.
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
    links: [
      { label: "Download APK", url: "https://github.com/rajmancode/ScanIP/releases/latest/download/ScanIP.apk", primary: true },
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
    links: [
      { label: "Try the web app", url: "https://rajmancode.github.io/Website_RajmanTech/surveymap/", primary: true },
      { label: "Download APK", url: "https://rajmancode.github.io/Website_RajmanTech/downloads/SurveyMap-1.0.apk" }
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
    // Example scans: add exported .glb files to assets/models/ and list them here.
    // e.g. { src: "assets/models/office.glb", label: "Office", caption: "A small office, scanned in 2 minutes" }
    models: [],
    links: [
      { label: "Download APK", url: "https://github.com/rajmancode/CameraMapper3D/releases/latest/download/ScanMesh.apk", primary: true },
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
    links: [
      { label: "Download APK", url: "https://github.com/rajmancode/SamAssist/releases/latest/download/SamAssist.apk", primary: true },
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
    screenshots: [
      { src: "assets/img/shots/logiheim-island.jpg", caption: "Beaches, forests and a river in its carved channel" },
      { src: "assets/img/shots/logiheim-first-project.jpg", caption: "Grassland, rock and rivers on soft hex terraces" }
    ],
    links: []
  }
];
