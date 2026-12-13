/* SurveyMap demo: a working, self-contained version of SurveyMap's core on an illustrated, made-up site.
   Drag pins, add pins, draw links, edit devices and IPs, and see the report update. Nothing is saved.
   Used on app.html#surveymap through apps.js (demo: "surveymap"). */
(function () {
  "use strict";
  window.RTDemos = window.RTDemos || {};

  var NS = "http://www.w3.org/2000/svg";
  var M_PER_UNIT = 0.2;               // map scale: 1 svg unit = 0.2 m (the map is 200 m wide)

  var CATS = {
    Gates: { color: "#d99a1c", types: ["Gate motor", "Barrier", "Intercom"] },
    CCTV: { color: "#3b82f6", types: ["CCTV camera", "PTZ camera", "Recorder / NVR"] },
    Networking: { color: "#14b8a6", types: ["Router / firewall", "Network switch", "Ubiquiti M5", "Ruijie V310", "Wi-Fi access point"] },
    Other: { color: "#94a3b8", types: ["Other"] }
  };
  var LINK_TYPES = [
    { id: "m5", name: "Wireless – Ubiquiti M5", color: "#3b82f6", dash: "11 7" },
    { id: "ruijie", name: "Wireless – Ruijie V310", color: "#a78bfa", dash: "11 7" },
    { id: "eth", name: "Ethernet cable", color: "#22c55e", dash: "" },
    { id: "fibre", name: "Fibre", color: "#f97316", dash: "" }
  ];

  function catOf(type) {
    for (var c in CATS) if (CATS[c].types.indexOf(type) !== -1) return c;
    return "Other";
  }
  function linkType(id) { for (var i = 0; i < LINK_TYPES.length; i++) if (LINK_TYPES[i].id === id) return LINK_TYPES[i]; return LINK_TYPES[0]; }

  function startState() {
    return {
      pins: [
        { id: 1, name: "Gatehouse", x: 150, y: 482, devices: [{ type: "Gate motor", ip: "" }, { type: "CCTV camera", ip: "192.168.10.24" }] },
        { id: 2, name: "Reception", x: 318, y: 318, devices: [{ type: "Router / firewall", ip: "192.168.10.1" }, { type: "Network switch", ip: "192.168.10.2" }] },
        { id: 3, name: "Warehouse A", x: 598, y: 262, devices: [{ type: "Recorder / NVR", ip: "192.168.10.20" }, { type: "Network switch", ip: "192.168.10.3" }, { type: "Ubiquiti M5", ip: "192.168.10.30" }] },
        { id: 4, name: "Car park pole", x: 470, y: 470, devices: [{ type: "CCTV camera", ip: "192.168.10.21" }, { type: "CCTV camera", ip: "192.168.10.22" }, { type: "Ubiquiti M5", ip: "192.168.10.31" }] },
        { id: 5, name: "Yard mast", x: 812, y: 452, devices: [{ type: "PTZ camera", ip: "192.168.10.23" }, { type: "Ruijie V310", ip: "192.168.10.32" }] },
        { id: 6, name: "Workshop", x: 846, y: 214, devices: [{ type: "Ruijie V310", ip: "192.168.10.33" }, { type: "Wi-Fi access point", ip: "192.168.10.40" }] }
      ],
      links: [
        { a: 1, b: 2, type: "eth" },
        { a: 2, b: 3, type: "fibre" },
        { a: 4, b: 3, type: "m5" },
        { a: 5, b: 6, type: "ruijie" },
        { a: 6, b: 3, type: "eth" }
      ],
      nextId: 7, selected: null, mode: "move", linkType: "m5", linkFrom: null, tab: "pin"
    };
  }

  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }

  // The illustrated site: a made-up business park by a harbour.
  function drawScene(g) {
    var parts = [
      ["rect", { x: 0, y: 0, width: 1000, height: 600, fill: "#71875a" }],
      ["path", { d: "M0 0 H1000 V58 C860 74 700 50 560 70 C420 90 260 60 120 78 C70 84 30 76 0 82 Z", fill: "#3b7d93" }],
      ["path", { d: "M0 82 C30 76 70 84 120 78 C260 60 420 90 560 70 C700 50 860 74 1000 58 V74 C860 90 700 66 560 86 C420 106 260 76 120 94 C70 100 30 92 0 98 Z", fill: "#cdbb8a" }],
      ["rect", { x: 0, y: 530, width: 1000, height: 34, fill: "#7b8087" }],
      ["rect", { x: 0, y: 545, width: 1000, height: 2, fill: "#e8e2c8", opacity: ".7" }],
      ["rect", { x: 200, y: 140, width: 30, height: 390, fill: "#7b8087" }],
      ["rect", { x: 230, y: 392, width: 700, height: 28, fill: "#7b8087" }],
      ["rect", { x: 720, y: 140, width: 26, height: 252, fill: "#7b8087" }],
      ["rect", { x: 380, y: 432, width: 210, height: 88, fill: "#8d9298" }],
      ["rect", { x: 700, y: 432, width: 230, height: 90, fill: "#a39a86" }],
      ["rect", { x: 104, y: 450, width: 72, height: 48, fill: "#b8a48a", stroke: "#5b4b3a", "stroke-width": 2 }],
      ["rect", { x: 254, y: 262, width: 130, height: 108, fill: "#c9c3b8", stroke: "#6b665e", "stroke-width": 2 }],
      ["rect", { x: 470, y: 160, width: 228, height: 212, fill: "#9aa3ab", stroke: "#5d656c", "stroke-width": 2 }],
      ["rect", { x: 784, y: 150, width: 150, height: 120, fill: "#b07a5a", stroke: "#6a4430", "stroke-width": 2 }],
      ["rect", { x: 254, y: 150, width: 120, height: 82, fill: "#c9c3b8", stroke: "#6b665e", "stroke-width": 2 }]
    ];
    parts.forEach(function (p) { g.appendChild(svgEl(p[0], p[1])); });
    // roof ridges and car park bays
    [[470, 266, 698, 266], [784, 210, 934, 210]].forEach(function (l) {
      g.appendChild(svgEl("line", { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: "rgba(0,0,0,.25)", "stroke-width": 2 }));
    });
    for (var i = 0; i < 10; i++) {
      g.appendChild(svgEl("line", { x1: 392 + i * 20, y1: 436, x2: 392 + i * 20, y2: 470, stroke: "#e8e2c8", "stroke-width": 1.5, opacity: ".8" }));
      g.appendChild(svgEl("line", { x1: 392 + i * 20, y1: 482, x2: 392 + i * 20, y2: 516, stroke: "#e8e2c8", "stroke-width": 1.5, opacity: ".8" }));
    }
    var trees = [[60, 150], [92, 190], [56, 240], [120, 300], [70, 360], [410, 140], [760, 330], [960, 330], [960, 380], [150, 400], [640, 470], [660, 500]];
    trees.forEach(function (t) {
      g.appendChild(svgEl("circle", { cx: t[0] + 3, cy: t[1] + 4, r: 17, fill: "rgba(0,0,0,.18)" }));
      g.appendChild(svgEl("circle", { cx: t[0], cy: t[1], r: 16, fill: "#3f6b34" }));
      g.appendChild(svgEl("circle", { cx: t[0] - 4, cy: t[1] - 4, r: 8, fill: "#4f7d40" }));
    });
    var labels = [[319, 252, "Reception"], [584, 210, "Warehouse A"], [859, 186, "Workshop"], [485, 427, "Car park"], [815, 486, "Yard"]];
    labels.forEach(function (l) {
      var t = svgEl("text", { x: l[0], y: l[1], "text-anchor": "middle", class: "smd-place" });
      t.textContent = l[2];
      g.appendChild(t);
    });
    // scale bar: 20 m
    g.appendChild(svgEl("rect", { x: 22, y: 568, width: 128, height: 24, rx: 6, fill: "rgba(255,255,255,.85)" }));
    g.appendChild(svgEl("path", { d: "M36 584 V590 H136 V584", fill: "none", stroke: "#111", "stroke-width": 2 }));
    var st = svgEl("text", { x: 86, y: 582, "text-anchor": "middle", class: "smd-scale" });
    st.textContent = "20 m";
    g.appendChild(st);
  }

  window.RTDemos.surveymap = function (host, el) {
    var S = startState();
    var pinById = function (id) { for (var i = 0; i < S.pins.length; i++) if (S.pins[i].id === id) return S.pins[i]; return null; };
    var len = function (l) {
      var a = pinById(l.a), b = pinById(l.b);
      return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * M_PER_UNIT);
    };
    var pinColor = function (p) { return p.devices.length ? CATS[catOf(p.devices[0].type)].color : CATS.Other.color; };

    /* ---------- layout ---------- */
    var hint = el("p", { class: "smd-hint", "aria-live": "polite" });
    var modeBtns = {};
    function modeButton(mode, label) {
      var b = el("button", { type: "button", class: "smd-btn", "aria-pressed": "false", text: label });
      b.addEventListener("click", function () { setMode(mode); });
      modeBtns[mode] = b;
      return b;
    }
    var typeSel = el("select", { class: "smd-select", "aria-label": "Link type" }, LINK_TYPES.map(function (t) {
      return el("option", { value: t.id, text: t.name });
    }));
    typeSel.addEventListener("change", function () { S.linkType = typeSel.value; });
    var reset = el("button", { type: "button", class: "smd-btn smd-ghost", text: "Reset demo" });
    reset.addEventListener("click", function () { S = startState(); typeSel.value = S.linkType; setMode("move"); });

    var toolbar = el("div", { class: "smd-toolbar" }, [
      el("div", { class: "smd-brand" }, [el("strong", { text: "SurveyMap" }), el("span", { text: "Demo site: Harbour Business Park" })]),
      el("div", { class: "smd-tools" }, [modeButton("move", "Select / move"), modeButton("add", "+ Add pin"), modeButton("link", "Draw link"), typeSel, reset])
    ]);

    var svg = svgEl("svg", { viewBox: "0 0 1000 600", class: "smd-map", role: "application", "aria-label": "Demo site map. Drag pins to move them." });
    var scene = svgEl("g", {}), linkLayer = svgEl("g", {}), pinLayer = svgEl("g", {});
    drawScene(scene);
    svg.appendChild(scene); svg.appendChild(linkLayer); svg.appendChild(pinLayer);

    var key = el("div", { class: "smd-key" }, Object.keys(CATS).slice(0, 3).map(function (c) {
      return el("span", null, [el("i", { class: "smd-dot", style: "background:" + CATS[c].color }), c]);
    }).concat(LINK_TYPES.map(function (t) {
      return el("span", null, [el("i", { class: "smd-line" + (t.dash ? " is-dashed" : ""), style: "color:" + t.color }), t.name]);
    })));

    var tabs = {}, panelBody = el("div", { class: "smd-panel-body" });
    function tabBtn(id, label) {
      var b = el("button", { type: "button", role: "tab", class: "smd-tab", text: label });
      b.addEventListener("click", function () { S.tab = id; renderPanel(); });
      tabs[id] = b;
      return b;
    }
    var panel = el("div", { class: "smd-panel" }, [
      el("div", { class: "smd-tabs", role: "tablist" }, [tabBtn("pin", "Locations"), tabBtn("links", "Links"), tabBtn("report", "Report")]),
      panelBody
    ]);

    host.appendChild(el("div", { class: "smd" }, [
      toolbar,
      el("div", { class: "smd-main" }, [el("div", { class: "smd-mapwrap" }, [el("div", { class: "smd-scroll" }, [svg]), hint, key]), panel])
    ]));

    /* ---------- map ---------- */
    function toSvg(evt) {
      var pt = svg.createSVGPoint();
      pt.x = evt.clientX; pt.y = evt.clientY;
      var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      return { x: Math.max(10, Math.min(990, p.x)), y: Math.max(10, Math.min(590, p.y)) };
    }

    function renderMap() {
      linkLayer.textContent = ""; pinLayer.textContent = "";
      S.links.forEach(function (l) {
        var a = pinById(l.a), b = pinById(l.b), t = linkType(l.type);
        linkLayer.appendChild(svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "rgba(0,0,0,.35)", "stroke-width": 7, "stroke-linecap": "round" }));
        linkLayer.appendChild(svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: t.color, "stroke-width": 4.5, "stroke-dasharray": t.dash, "stroke-linecap": "round" }));
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        var tag = svgEl("g", { class: "smd-len" });
        tag.appendChild(svgEl("rect", { x: mx - 20, y: my - 11, width: 40, height: 20, rx: 5 }));
        var tx = svgEl("text", { x: mx, y: my + 4, "text-anchor": "middle" });
        tx.textContent = len(l) + " m";
        tag.appendChild(tx);
        linkLayer.appendChild(tag);
      });
      S.pins.forEach(function (p, i) {
        var g = svgEl("g", { class: "smd-pin" + (S.selected === p.id ? " is-sel" : "") + (S.linkFrom === p.id ? " is-from" : ""), transform: "translate(" + p.x + " " + p.y + ")", "data-id": p.id });
        g.appendChild(svgEl("circle", { r: 22, class: "smd-halo" }));
        g.appendChild(svgEl("circle", { r: 15, fill: pinColor(p), stroke: "#fff", "stroke-width": 3 }));
        var n = svgEl("text", { y: 5, "text-anchor": "middle", class: "smd-num" });
        n.textContent = String(i + 1);
        g.appendChild(n);
        var label = svgEl("g", { class: "smd-label" });
        var w = Math.max(48, p.name.length * 8.4 + 16);
        label.appendChild(svgEl("rect", { x: 20, y: -13, width: w, height: 24, rx: 5 }));
        var lt = svgEl("text", { x: 28, y: 4 });
        lt.textContent = p.name;
        label.appendChild(lt);
        g.appendChild(label);
        pinLayer.appendChild(g);
      });
    }

    var drag = null;
    svg.addEventListener("pointerdown", function (e) {
      var g = e.target.closest(".smd-pin");
      if (g) {
        var id = +g.getAttribute("data-id");
        if (S.mode === "link") { linkClick(id); return; }
        S.selected = id; S.tab = "pin";
        if (S.mode === "move") {
          var p = pinById(id), at = toSvg(e);
          drag = { id: id, dx: p.x - at.x, dy: p.y - at.y, moved: false };
          svg.setPointerCapture(e.pointerId);
        }
        renderMap(); renderPanel();
        return;
      }
      if (S.mode === "add") {
        var at2 = toSvg(e);
        var pin = { id: S.nextId++, name: "Location " + (S.pins.length + 1), x: Math.round(at2.x), y: Math.round(at2.y), devices: [] };
        S.pins.push(pin);
        S.selected = pin.id; S.tab = "pin";
        setMode("move");
        setTimeout(function () { var i = host.querySelector(".smd-name"); if (i) { i.focus(); i.select(); } }, 0);
      }
    });
    svg.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var p = pinById(drag.id), at = toSvg(e);
      p.x = Math.round(at.x + drag.dx); p.y = Math.round(at.y + drag.dy);
      drag.moved = true;
      renderMap();
    });
    function endDrag() { if (drag && drag.moved) renderPanel(); drag = null; }
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

    function linkClick(id) {
      if (S.linkFrom === null) { S.linkFrom = id; setHint(); renderMap(); return; }
      if (S.linkFrom !== id) {
        var exists = S.links.some(function (l) { return (l.a === S.linkFrom && l.b === id) || (l.b === S.linkFrom && l.a === id); });
        if (!exists) S.links.push({ a: S.linkFrom, b: id, type: S.linkType });
        S.tab = "links";
      }
      S.linkFrom = null;
      setHint(); renderMap(); renderPanel();
    }

    function setMode(m) {
      S.mode = m; S.linkFrom = null;
      Object.keys(modeBtns).forEach(function (k) { modeBtns[k].setAttribute("aria-pressed", k === m ? "true" : "false"); });
      svg.classList.toggle("is-adding", m === "add");
      setHint(); renderMap(); renderPanel();
    }
    function setHint() {
      hint.textContent = S.mode === "add" ? "Tap the map where the hardware is to drop a pin." :
        S.mode === "link" ? (S.linkFrom === null ? "Tap the first pin of the link." : "Now tap the pin it connects to.") :
        "Drag a pin to move it, or tap one to see its devices.";
    }

    /* ---------- panel ---------- */
    function typeSelect(dev) {
      var s = el("select", { class: "smd-select", "aria-label": "Device type" }, Object.keys(CATS).map(function (c) {
        return el("optgroup", { label: c }, CATS[c].types.map(function (t) { return el("option", { value: t, text: t }); }));
      }));
      s.value = dev.type;
      return s;
    }

    function pinEditor(p) {
      var idx = S.pins.indexOf(p) + 1;
      var name = el("input", { class: "smd-input smd-name", value: p.name, "aria-label": "Location name" });
      name.addEventListener("input", function () { p.name = name.value || "Location " + idx; renderMap(); });
      var list = el("div", { class: "smd-devs" }, p.devices.map(function (d, i) {
        var s = typeSelect(d);
        s.addEventListener("change", function () { d.type = s.value; renderMap(); renderPanel(); });
        var ip = el("input", { class: "smd-input smd-ip", value: d.ip, placeholder: "IP (optional)", inputmode: "decimal", "aria-label": "IP address" });
        var err = el("span", { class: "smd-err" });
        ip.addEventListener("input", function () {
          d.ip = ip.value.trim();
          var ok = !d.ip || /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(d.ip);
          ip.classList.toggle("bad", !ok);
          err.textContent = ok ? "" : "That doesn't look like an IPv4 address";
        });
        var del = el("button", { type: "button", class: "smd-x", "aria-label": "Remove device", text: "×" });
        del.addEventListener("click", function () { p.devices.splice(i, 1); renderMap(); renderPanel(); });
        return el("div", { class: "smd-dev", style: "border-color:" + CATS[catOf(d.type)].color }, [s, ip, del, err]);
      }));
      var add = el("button", { type: "button", class: "smd-btn", text: "+ Device" });
      add.addEventListener("click", function () { p.devices.push({ type: "CCTV camera", ip: "" }); renderMap(); renderPanel(); });
      var remove = el("button", { type: "button", class: "smd-btn smd-danger", text: "Delete pin" });
      remove.addEventListener("click", function () {
        S.links = S.links.filter(function (l) { return l.a !== p.id && l.b !== p.id; });
        S.pins.splice(S.pins.indexOf(p), 1);
        S.selected = null; renderMap(); renderPanel();
      });
      var back = el("button", { type: "button", class: "smd-back", text: "← All locations" });
      back.addEventListener("click", function () { S.selected = null; renderMap(); renderPanel(); });
      return [back, el("div", { class: "smd-pinhead" }, [el("span", { class: "smd-badge", style: "background:" + pinColor(p), text: String(idx) }), name]),
        p.devices.length ? list : el("p", { class: "smd-empty", text: "No devices yet. Add what's at this location." }),
        el("div", { class: "smd-row" }, [add, remove])];
    }

    function pinList() {
      return [el("ul", { class: "smd-list" }, S.pins.map(function (p, i) {
        var b = el("button", { type: "button", class: "smd-item" }, [
          el("span", { class: "smd-badge", style: "background:" + pinColor(p), text: String(i + 1) }),
          el("span", { class: "smd-item-name", text: p.name }),
          el("span", { class: "smd-item-meta", text: p.devices.length + (p.devices.length === 1 ? " device" : " devices") })
        ]);
        b.addEventListener("click", function () { S.selected = p.id; renderMap(); renderPanel(); });
        return el("li", null, [b]);
      })), el("p", { class: "smd-note", text: "Tip: use + Add pin, then tap the map." })];
    }

    function linksView() {
      if (!S.links.length) return [el("p", { class: "smd-empty", text: "No links yet. Choose Draw link, then tap two pins." })];
      var out = [];
      LINK_TYPES.forEach(function (t) {
        var ls = S.links.filter(function (l) { return l.type === t.id; });
        if (!ls.length) return;
        var total = ls.reduce(function (s, l) { return s + len(l); }, 0);
        out.push(el("h4", { class: "smd-lt" }, [el("i", { class: "smd-line" + (t.dash ? " is-dashed" : ""), style: "color:" + t.color }), t.name + " · " + ls.length + " · " + total + " m"]));
        out.push(el("ul", { class: "smd-list" }, ls.map(function (l) {
          var a = pinById(l.a), b = pinById(l.b);
          var del = el("button", { type: "button", class: "smd-x", "aria-label": "Delete link", text: "×" });
          del.addEventListener("click", function () { S.links.splice(S.links.indexOf(l), 1); renderMap(); renderPanel(); });
          return el("li", { class: "smd-link" }, [
            el("span", { text: (S.pins.indexOf(a) + 1) + " " + a.name + " → " + (S.pins.indexOf(b) + 1) + " " + b.name }),
            el("strong", { text: len(l) + " m" }), del
          ]);
        })));
      });
      var all = S.links.reduce(function (s, l) { return s + len(l); }, 0);
      out.push(el("p", { class: "smd-total" }, [el("span", { text: "All links" }), el("strong", { text: S.links.length + " · " + all + " m" })]));
      return out;
    }

    function siteText() {
      var lines = ["Site pins for Harbour Business Park (demo)"];
      S.pins.forEach(function (p, i) {
        lines.push((i + 1) + ". " + p.name);
        p.devices.forEach(function (d) { lines.push("   - [" + catOf(d.type) + "] " + d.type + (d.ip ? ": " + d.ip : "")); });
      });
      if (S.links.length) {
        lines.push("Links:");
        S.links.forEach(function (l) {
          var a = pinById(l.a), b = pinById(l.b);
          lines.push("   " + a.name + " → " + b.name + ": " + linkType(l.type).name + ", " + len(l) + " m");
        });
      }
      return lines.join("\n");
    }

    function reportView() {
      var devs = S.pins.reduce(function (s, p) { return s + p.devices.length; }, 0);
      var all = S.links.reduce(function (s, l) { return s + len(l); }, 0);
      var tiles = [["Locations", S.pins.length], ["Devices", devs], ["Links", S.links.length], ["Cable and links", all + " m"]];
      var area = el("textarea", { class: "smd-text", rows: 9, readonly: "", "aria-label": "Site list as text" });
      area.value = siteText();
      var copy = el("button", { type: "button", class: "smd-btn smd-primary", text: "Copy list" });
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy list"; }, 1500); };
        try {
          navigator.clipboard.writeText(area.value).then(done, function () { area.select(); copy.textContent = "Select and copy"; });
        } catch (err) { area.select(); copy.textContent = "Select and copy"; }
      });
      return [el("div", { class: "smd-tiles" }, tiles.map(function (t) {
        return el("div", { class: "smd-tile" }, [el("span", { text: t[0] }), el("strong", { text: String(t[1]) })]);
      })), area, el("div", { class: "smd-row" }, [copy]),
      el("p", { class: "smd-note", text: "In the app this becomes a printable site report with the map, a hardware register and photos." })];
    }

    function renderPanel() {
      Object.keys(tabs).forEach(function (k) { tabs[k].setAttribute("aria-selected", S.tab === k ? "true" : "false"); });
      panelBody.textContent = "";
      var sel = S.selected !== null ? pinById(S.selected) : null;
      var parts = S.tab === "links" ? linksView() : S.tab === "report" ? reportView() : (sel ? pinEditor(sel) : pinList());
      parts.forEach(function (n) { if (n) panelBody.appendChild(n); });
    }

    typeSel.value = S.linkType;
    setMode("move");
  };
})();
