/* ScanIP demo: a phone-sized simulation of a ScanIP scan on a made-up office network.
   Run a scan, filter devices, open one for its details, see the network map and the CSV export.
   Used on app.html#scanip through apps.js (demo: "scanip"). Nothing here touches a real network. */
(function () {
  "use strict";
  window.RTDemos = window.RTDemos || {};

  var ICONS = {
    router: "M4 15h16v4H4zM7 17h.01M10 17h.01M8 11a6 6 0 0 1 8 0M5.5 8.5a9.5 9.5 0 0 1 13 0",
    switch: "M3 9h18v7H3zM6 12.5h1M9 12.5h1M12 12.5h1M15 12.5h1M18 12.5h1",
    ap: "M12 18h.01M8.5 14.5a5 5 0 0 1 7 0M5.5 11.5a9 9 0 0 1 13 0M3 8.5a13 13 0 0 1 18 0",
    camera: "M3 8h12v8H3zM15 11l6-3v8l-6-3M7 16v4h6",
    pc: "M3 4h18v12H3zM8 20h8M12 16v4",
    phone: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
    printer: "M6 9V3h12v6M6 17H4v-8h16v8h-2M6 14h12v7H6z",
    nas: "M5 3h14v18H5zM8 7h8M8 11h8M8 17h.01",
    tv: "M3 5h18v12H3zM8 21h8",
    chip: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"
  };
  var SERVICES = {
    HTTP: [80, "HTTP", "Web page"], HTTPS: [443, "HTTPS", "Web page (TLS)"], SSH: [22, "SSH", "OpenSSH 9.2"],
    SMB: [445, "SMB", "File sharing"], RTSP: [554, "RTSP", "Video stream"], SNMP: [161, "SNMP", "v2c, community public"],
    IPP: [631, "IPP", "Printer"], UPnP: [1900, "UPnP", "Media renderer"], RDP: [3389, "RDP", "Remote desktop"]
  };
  // Made-up office network. port: where the device plugs into the managed switch (from SNMP); wifi: via the access point.
  var DEVICES = [
    { ip: 1, name: "UDM-Office", vendor: "Ubiquiti Inc.", mac: "74:83:C2:1A:2B:01", icon: "router", svc: ["HTTP", "HTTPS", "SSH"], tags: ["Gateway"], up: "internet" },
    { ip: 2, name: "GS308E", vendor: "NETGEAR", mac: "94:A6:7E:3C:10:02", icon: "switch", svc: ["HTTP", "SNMP"], up: "router", note: "Managed switch, read over SNMP" },
    { ip: 3, name: "Office-AP", vendor: "Ruijie Networks", mac: "58:69:6C:44:01:03", icon: "ap", svc: ["HTTPS"], port: 2 },
    { ip: 10, name: "NVR-Yard", vendor: "Hikvision", mac: "BC:AD:28:90:11:10", icon: "camera", svc: ["HTTP", "RTSP"], port: 3 },
    { ip: 11, name: "CAM-Gate", vendor: "Hikvision", mac: "BC:AD:28:90:11:11", icon: "camera", svc: ["HTTP", "RTSP"], port: 4 },
    { ip: 12, name: "CAM-Carpark", vendor: "Hikvision", mac: "BC:AD:28:90:11:12", icon: "camera", svc: ["HTTP", "RTSP"], port: 5 },
    { ip: 13, name: "CAM-Rear", vendor: "Hikvision", mac: "BC:AD:28:90:11:13", icon: "camera", svc: ["HTTP", "RTSP"], port: 6 },
    { ip: 20, name: "NAS01", vendor: "Synology", mac: "00:11:32:7D:20:20", icon: "nas", svc: ["HTTP", "HTTPS", "SMB", "SSH"], port: 7 },
    { ip: 21, name: "DESKTOP-7Q2LK", vendor: "Dell Inc.", mac: "D8:9E:F3:12:55:21", icon: "pc", svc: [], tags: ["Firewalled"], port: 8, note: "Ignores ping and every port; found through ARP" },
    { ip: 23, name: "This phone", vendor: "Private MAC", mac: "Hidden by Android", icon: "phone", svc: [], tags: ["This device"], wifi: true },
    { ip: 30, name: "HP-LaserJet", vendor: "HP Inc.", mac: "3C:52:82:6E:30:30", icon: "printer", svc: ["HTTP", "IPP"], wifi: true },
    { ip: 31, name: "Meeting-room-TV", vendor: "Samsung Electronics", mac: "8C:79:F5:AA:31:31", icon: "tv", svc: ["UPnP"], wifi: true },
    { ip: 40, name: "raspberrypi", vendor: "Raspberry Pi Trading", mac: "D8:3A:DD:40:40:40", icon: "chip", svc: ["SSH"], wifi: true }
  ];
  var NET = "192.168.1.";

  window.RTDemos.scanip = function (host, el) {
    var S = { phase: "idle", done: 0, found: [], filter: "", tab: "devices", detail: null, sheet: null, timer: null };

    function icon(name) {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
      var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
      p.setAttribute("d", ICONS[name]);
      svg.appendChild(p);
      return svg;
    }

    var screen = el("div", { class: "sid-screen" });
    var navBtns = {};
    function navBtn(id, label, ic) {
      var b = el("button", { type: "button", class: "sid-nav-btn", text: "" }, [el("span", { class: "sid-nav-ic" }, [icon(ic)]), el("span", { text: label })]);
      b.addEventListener("click", function () { S.tab = id; S.detail = null; S.sheet = null; render(); });
      navBtns[id] = b;
      return b;
    }
    var share = el("button", { type: "button", class: "sid-share", "aria-label": "Share as CSV", text: "CSV" });
    share.addEventListener("click", function () { S.sheet = S.sheet === "csv" ? null : "csv"; render(); });

    var phone = el("div", { class: "sid-phone" }, [
      el("div", { class: "sid-top" }, [el("div", { class: "sid-brand" }, [el("strong", { text: "ScanIP" }), el("span", { text: "by RajmanTech" })]), share]),
      screen,
      el("nav", { class: "sid-nav", "aria-label": "ScanIP demo tabs" }, [navBtn("devices", "Devices", "pc"), navBtn("map", "Map", "switch")])
    ]);
    host.appendChild(el("div", { class: "sid" }, [phone, el("div", { class: "sid-side" }, [
      el("h3", { text: "Try it" }),
      el("ol", { class: "sid-steps" }, [
        el("li", { text: "Press Scan. Devices appear as ScanIP sweeps the network, with names, vendors and services." }),
        el("li", { text: "Watch for the firewalled PC: it ignores ping, so ScanIP finds it in a second pass." }),
        el("li", { text: "Tap a device for its ports, MAC and the switch port it's plugged into." }),
        el("li", { text: "Open Map to see the network drawn from the switch's SNMP tables." }),
        el("li", { text: "Filter by name, IP, vendor or service, and see the CSV export." })
      ]),
      el("p", { class: "sid-note", text: "A simulation with a made-up network. The real app scans the network your phone is on." })
    ])]));

    function startScan() {
      clearInterval(S.timer);
      S.phase = "ping"; S.done = 0; S.found = []; S.detail = null; S.sheet = null; S.tab = "devices";
      S.timer = setInterval(function () {
        if (S.phase === "ping") {
          S.done = Math.min(254, S.done + 6);
          DEVICES.forEach(function (d) {
            if (d.ip <= S.done && !d.tags && S.found.indexOf(d) === -1) S.found.push(d);
            if (d.ip <= S.done && d.tags && d.tags[0] !== "Firewalled" && S.found.indexOf(d) === -1) S.found.push(d);
          });
          if (S.done >= 254) { S.phase = "arp"; S.done = 0; }
        } else if (S.phase === "arp") {
          S.done = Math.min(254, S.done + 18);
          DEVICES.forEach(function (d) { if (d.tags && d.tags[0] === "Firewalled" && d.ip <= S.done && S.found.indexOf(d) === -1) S.found.push(d); });
          if (S.done >= 254) { S.phase = "done"; clearInterval(S.timer); }
        }
        S.found.sort(function (a, b) { return a.ip - b.ip; });
        render();
      }, 60);
      render();
    }

    function badges(d) {
      return el("div", { class: "sid-badges" }, d.svc.map(function (s) { return el("span", { class: "sid-svc", text: s }); }));
    }

    function devRow(d) {
      var b = el("button", { type: "button", class: "sid-dev" }, [
        el("span", { class: "sid-ic sid-ic-" + d.icon }, [icon(d.icon)]),
        el("span", { class: "sid-dev-main" }, [
          el("span", { class: "sid-dev-name" }, [d.name].concat((d.tags || []).map(function (t) { return el("span", { class: "sid-tag sid-tag-" + t.toLowerCase().replace(/ /g, "-"), text: t }); }))),
          el("span", { class: "sid-mono", text: NET + d.ip }),
          el("span", { class: "sid-vendor", text: d.vendor }),
          d.svc.length ? badges(d) : null
        ])
      ]);
      b.addEventListener("click", function () { S.detail = d; render(); });
      return b;
    }

    function devicesView() {
      var parts = [el("div", { class: "sid-card" }, [
        el("h4", { text: "Wi-Fi" }),
        el("dl", null, [["This device", NET + "23/24"], ["Gateway", NET + "1"], ["DNS", NET + "1"], ["Range", NET + "1 – " + NET + "254"]].reduce(function (a, r) {
          return a.concat([el("dt", { text: r[0] }), el("dd", { class: "sid-mono", text: r[1] })]);
        }, []))
      ])];
      var scanBtn = el("button", { type: "button", class: "sid-scan", text: S.phase === "idle" ? "Scan" : S.phase === "done" ? "Scan again" : "Scanning…" });
      if (S.phase === "ping" || S.phase === "arp") scanBtn.setAttribute("disabled", "");
      scanBtn.addEventListener("click", startScan);
      parts.push(scanBtn);
      if (S.phase !== "idle") {
        var pct = S.phase === "done" ? 100 : S.phase === "ping" ? S.done / 254 * 80 : 80 + S.done / 254 * 20;
        var status = S.phase === "ping" ? "Pinging hosts: " + S.done + " of 254 · " + S.found.length + " found" :
          S.phase === "arp" ? "Checking for firewalled hosts… · " + S.found.length + " found" :
          "Scan complete · " + S.found.length + " devices";
        parts.push(el("div", { class: "sid-progress" }, [el("i", { style: "width:" + pct + "%" })]));
        parts.push(el("p", { class: "sid-status", "aria-live": "polite", text: status }));
        parts.push(filterBox);
        parts.push(el("p", { class: "sid-subnet", text: NET + "0/24" }));
        parts.push(listHost);
      }
      return parts;
    }
    var listHost = el("div", { class: "sid-list" });
    var filterBox = el("input", { class: "sid-filter", placeholder: "Filter by name, IP, MAC, vendor, service", "aria-label": "Filter devices" });
    filterBox.addEventListener("input", function () { S.filter = filterBox.value; renderList(); });
    function renderList() {
      var q = S.filter.trim().toLowerCase();
      var shown = S.found.filter(function (d) {
        return !q || [d.name, NET + d.ip, d.vendor, d.mac].concat(d.svc).join(" ").toLowerCase().indexOf(q) !== -1;
      });
      listHost.textContent = "";
      shown.forEach(function (d) { listHost.appendChild(devRow(d)); });
      if (!shown.length && S.found.length) listHost.appendChild(el("p", { class: "sid-empty", text: "No devices match." }));
    }

    function detailView(d) {
      var back = el("button", { type: "button", class: "sid-back", text: "← Devices" });
      back.addEventListener("click", function () { S.detail = null; render(); });
      var toast = el("p", { class: "sid-toast", "aria-live": "polite" });
      function act(label, msg) {
        var b = el("button", { type: "button", class: "sid-act", text: label });
        b.addEventListener("click", function () { toast.textContent = msg; });
        return b;
      }
      var where = d.port ? "GS308E · port " + d.port : d.wifi ? "Office-AP (Wi-Fi)" : d.up === "router" ? "UDM-Office · port 1" : "Internet";
      return [back,
        el("div", { class: "sid-dhead" }, [el("span", { class: "sid-ic sid-ic-" + d.icon }, [icon(d.icon)]), el("div", null, [
          el("h4", { text: d.name }), el("span", { class: "sid-mono", text: NET + d.ip })])]),
        el("dl", { class: "sid-dl" }, [["Vendor", d.vendor], ["MAC", d.mac], ["Connected to", where]].concat(d.note ? [["Note", d.note]] : []).reduce(function (a, r) {
          return a.concat([el("dt", { text: r[0] }), el("dd", { text: r[1] })]);
        }, [])),
        el("h5", { text: "Open ports" }),
        d.svc.length ? el("ul", { class: "sid-ports" }, d.svc.map(function (s) {
          var x = SERVICES[s];
          return el("li", null, [el("span", { class: "sid-mono", text: String(x[0]) }), el("strong", { text: x[1] }), el("span", { text: x[2] })]);
        })) : el("p", { class: "sid-empty", text: d.tags && d.tags[0] === "Firewalled" ? "None answer: this device is firewalled." : "None found." }),
        el("div", { class: "sid-acts" }, [
          act("Open web page", d.svc.indexOf("HTTP") !== -1 || d.svc.indexOf("HTTPS") !== -1 ? "Demo: in the app this opens http://" + NET + d.ip + " in your browser." : "Demo: no web page on this device."),
          act("Ping again", "Demo: reply from " + NET + d.ip + " in " + (2 + d.ip % 7) + " ms."),
          act("Wake-on-LAN", "Demo: magic packet sent to " + d.mac + ".")
        ]), toast];
    }

    function mapView() {
      if (!S.found.length) return [el("p", { class: "sid-empty", text: "Run a scan first, then the map is drawn from what ScanIP finds." })];
      var has = function (d) { return S.found.indexOf(d) !== -1; };
      function node(d, extra) {
        var b = el("button", { type: "button", class: "sid-node" }, [el("span", { class: "sid-ic sid-ic-" + d.icon }, [icon(d.icon)]), el("span", null, [el("strong", { text: d.name }), el("span", { class: "sid-mono", text: (extra ? extra + " · " : "") + NET + d.ip })])]);
        b.addEventListener("click", function () { S.tab = "devices"; S.detail = d; render(); });
        return b;
      }
      var router = DEVICES[0], sw = DEVICES[1], ap = DEVICES[2];
      var wired = DEVICES.filter(function (d) { return d.port && d !== ap && has(d); });
      var wifi = DEVICES.filter(function (d) { return d.wifi && has(d); });
      return [el("ul", { class: "sid-tree" }, [el("li", null, [
        has(router) ? node(router, "Gateway") : null,
        el("ul", null, [el("li", null, [
          has(sw) ? node(sw, "SNMP") : null,
          el("ul", null, (has(ap) ? [el("li", null, [node(ap, "Port 2"), el("ul", { class: "sid-wifi" }, wifi.map(function (d) { return el("li", null, [node(d, "Wi-Fi")]); }))])] : [])
            .concat(wired.map(function (d) { return el("li", null, [node(d, "Port " + d.port)]); })))
        ])])
      ])]), el("p", { class: "sid-note", text: "Port links come from the switch's MAC table over SNMP. Wi-Fi devices hang off the access point." })];
    }

    function csvSheet() {
      var rows = ["IP,Name,Vendor,MAC,Services,Tags"].concat(S.found.map(function (d) {
        return [NET + d.ip, d.name, d.vendor, d.mac, d.svc.join(" "), (d.tags || []).join(" ")].map(function (v) { return /[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(",");
      }));
      var area = el("textarea", { class: "sid-csv", rows: 8, readonly: "", "aria-label": "CSV export" });
      area.value = S.found.length ? rows.join("\n") : "Run a scan first.";
      var close = el("button", { type: "button", class: "sid-act", text: "Close" });
      close.addEventListener("click", function () { S.sheet = null; render(); });
      return el("div", { class: "sid-sheet" }, [el("h4", { text: "Share as CSV" }), area, el("div", { class: "sid-acts" }, [close])]);
    }

    function render() {
      Object.keys(navBtns).forEach(function (k) { navBtns[k].setAttribute("aria-current", S.tab === k ? "page" : "false"); });
      var keepScroll = screen.scrollTop;
      screen.textContent = "";
      var parts = S.detail ? detailView(S.detail) : S.tab === "map" ? mapView() : devicesView();
      parts.forEach(function (n) { if (n) screen.appendChild(n); });
      if (!S.detail && S.tab === "devices") renderList();
      if (S.sheet === "csv") screen.appendChild(csvSheet());
      screen.scrollTop = S.detail ? 0 : keepScroll;
    }
    render();
  };
})();
