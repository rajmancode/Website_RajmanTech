/* RajmanTech site: builds the app cards, filters and contact details from
   apps.js and site-config.js. You shouldn't need to edit this file to add an app. */
(function () {
  "use strict";

  var SITE = window.SITE || { contact: {}, links: {} };
  var ALL = (window.APPS || []).slice();
  var APPS = ALL.filter(function (a) { return a.section !== "gaming"; });
  var GAMES = ALL.filter(function (a) { return a.section === "gaming"; });

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === undefined || v === null || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else node.setAttribute(k, v);
      });
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  }

  function isSet(v) {
    return typeof v === "string" && v.trim() !== "" && v.indexOf("__") !== 0;
  }

  /* ---------- Apps ---------- */
  var STATUS_ORDER = { "Available": 0, "Beta": 0, "In development": 2, "Coming soon": 3 };
  APPS.sort(function (a, b) {
    if (!!b.featured - !!a.featured) return !!b.featured - !!a.featured;
    return (STATUS_ORDER[a.status] || 9) - (STATUS_ORDER[b.status] || 9);
  });

  var platforms = [];
  APPS.forEach(function (a) {
    (a.platform || []).forEach(function (p) {
      if (platforms.indexOf(p) === -1) platforms.push(p);
    });
  });

  function appCard(app) {
    var head = el("div", { class: "app-head" }, [
      el("img", { class: "app-icon", src: app.icon, alt: "", width: 64, height: 64, loading: "lazy" }),
      el("div", { class: "app-title" }, [
        el("h3", { text: app.name }),
        el("p", { class: "app-cat", text: app.category })
      ]),
      el("span", { class: "status status-" + slug(app.status), text: app.status })
    ]);

    var chips = el("ul", { class: "chips", "aria-label": "Platforms" },
      (app.platform || []).map(function (p) { return el("li", { text: p }); }));

    var feats = el("ul", { class: "features" },
      (app.features || []).map(function (f) { return el("li", { text: f }); }));

    var actions = appActions(app);
    var more = el("button", { type: "button", class: "btn btn-sm btn-ghost more-btn", "aria-haspopup": "dialog", text: "More info" });
    more.addEventListener("click", function () { openDetail(app); });
    actions.appendChild(more);

    var models = app.models || [];
    var shots = app.screenshots || [];
    var media = models.length ? modelViewer(app, models) :
      shots.length ? shotRow(app, shots.slice(0, 3)) :
      app.screenshot ? el("div", { class: "app-shot" }, [
        el("img", { src: app.screenshot, alt: app.name + " screenshot", loading: "lazy" })
      ]) : null;

    var card = el("article", {
      class: "app-card" + (app.featured ? " is-featured" : "") + (media ? " has-shot" : ""),
      id: "app-" + app.id,
      "data-platforms": (app.platform || []).join("|")
    }, [
      media,
      el("div", { class: "app-body" }, [head, el("p", { class: "app-summary", text: app.summary }), chips, feats, actions])
    ]);
    // Clicking anywhere on the card (except its buttons and 3D viewer) opens more info.
    card.addEventListener("click", function (e) {
      if (e.target.closest("a, button, .app-models")) return;  // screenshots open the info too
      openDetail(app);
    });
    return card;
  }

  // 3D models (e.g. ScanMesh scans): a viewer you can spin and zoom, with buttons to switch model.
  var MODEL_VIEWER = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";
  // On the Claude-hosted copy of the site, .glb files are stored as assets: SITE.assetMap
  // (site-config.js) maps each file path to its asset url. Elsewhere the path is used as is.
  function assetUrl(src) { return (SITE.assetMap && SITE.assetMap[src]) || src; }

  function modelViewer(app, models) {
    if (!document.querySelector('script[data-model-viewer]')) {
      var s = el("script", { type: "module", src: MODEL_VIEWER, "data-model-viewer": "1" });
      document.head.appendChild(s);
    }
    var mv = el("model-viewer", {
      src: assetUrl(models[0].src), alt: app.name + " 3D model: " + (models[0].caption || ""),
      "camera-controls": "", "auto-rotate": "", "touch-action": "pan-y",
      "shadow-intensity": "0.6", exposure: "1", loading: "lazy"
    });
    var cap = el("p", { class: "model-cap", text: models[0].caption || "" });
    var hint = el("p", { class: "model-hint", text: "Drag to turn, pinch or scroll to zoom" });
    var picks = el("div", { class: "model-picks", role: "group", "aria-label": app.name + " example models" });
    models.forEach(function (m, i) {
      var b = el("button", { type: "button", class: "model-pick", "aria-pressed": i === 0 ? "true" : "false", text: m.label || ("Model " + (i + 1)) });
      b.addEventListener("click", function () {
        mv.setAttribute("src", assetUrl(m.src));
        mv.setAttribute("alt", app.name + " 3D model: " + (m.caption || ""));
        cap.textContent = m.caption || "";
        picks.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
      picks.appendChild(b);
    });
    return el("div", { class: "app-models" }, [mv, hint, cap, models.length > 1 ? picks : null]);
  }

  // UI screenshots: a row on the card (first few), a scrolling strip in "More info" (all).
  function shotRow(app, shots) {
    return el("div", { class: "app-shots" }, shots.map(function (sh) {
      return el("img", { src: sh.src, alt: app.name + " screenshot" + (sh.caption ? ": " + sh.caption : ""), loading: "lazy" });
    }));
  }
  function shotStrip(app, shots) {
    var track = el("div", { class: "shot-track", tabindex: "0", "aria-label": app.name + " screenshots" }, shots.map(function (sh) {
      return el("figure", { class: "shot" }, [
        el("img", { src: sh.src, alt: app.name + " screenshot" + (sh.caption ? ": " + sh.caption : ""), loading: "lazy" }),
        sh.caption ? el("figcaption", { text: sh.caption }) : null
      ]);
    }));
    function go(dir) {
      var item = track.querySelector(".shot");
      var step = item ? item.getBoundingClientRect().width + 14 : track.clientWidth;
      track.scrollBy({ left: dir * step, behavior: "smooth" });
    }
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    var prev = el("button", { type: "button", class: "shot-nav", "aria-label": "Previous screenshot", text: "\u2039" });
    var next = el("button", { type: "button", class: "shot-nav", "aria-label": "Next screenshot", text: "\u203a" });
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    return el("div", { class: "shot-strip" }, [track, shots.length > 1 ? el("div", { class: "shot-navs" }, [prev, next]) : null]);
  }

  function appActions(app) {
    var actions = el("div", { class: "app-actions" });
    var links = app.links || [];
    var hasPrimary = links.some(function (l) { return l.primary; });
    if (!hasPrimary) {
      actions.appendChild(el("a", {
        class: "btn btn-sm btn-primary",
        href: "#contact", "data-topic": app.name,
        text: app.status === "Coming soon" || app.status === "In development" ? "Ask to be notified" : "Ask about early access"
      }));
    }
    links.forEach(function (l) {
      actions.appendChild(el("a", {
        class: "btn btn-sm " + (l.primary ? "btn-primary" : "btn-ghost"),
        href: l.url, rel: "noopener", target: /^https?:/.test(l.url) ? "_blank" : null,
        text: l.label
      }));
    });
    return actions;
  }

  /* ---------- More info (dialog) ---------- */
  var dlg = el("dialog", { class: "app-detail", "aria-labelledby": "detail-title" });
  document.body.appendChild(dlg);
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) closeDetail();                      // click on the dimmed backdrop
    else if (e.target.closest('a[href^="#"]')) closeDetail();  // e.g. "Ask about early access"
  });
  function closeDetail() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); } }

  function openDetail(app) {
    dlg.textContent = "";
    var close = el("button", { type: "button", class: "detail-close", "aria-label": "Close", text: "\u00d7" });
    close.addEventListener("click", closeDetail);

    var media = null;
    if (app.models && app.models.length) media = modelViewer(app, app.models);
    else if (app.screenshots && app.screenshots.length) media = shotStrip(app, app.screenshots);
    else if (app.screenshot) media = el("div", { class: "app-shot" }, [el("img", { src: app.screenshot, alt: app.name + " screenshot" })]);

    var list = app.more && app.more.length ? app.more : (app.features || []);  // "more" is the fuller list
    dlg.appendChild(el("div", { class: "detail-inner" }, [
      close,
      el("div", { class: "detail-head" }, [
        el("img", { class: "app-icon", src: app.icon, alt: "", width: 72, height: 72 }),
        el("div", { class: "app-title" }, [
          el("h2", { id: "detail-title", text: app.name }),
          el("p", { class: "app-cat", text: app.category })
        ]),
        el("span", { class: "status status-" + slug(app.status), text: app.status })
      ]),
      media,
      el("div", { class: "detail-body" }, [
        el("div", { class: "detail-about" }, (app.about && app.about.length ? app.about : [app.summary]).map(function (t) {
          return el("p", { text: t });
        })),
        app.models && app.models.length && app.screenshots && app.screenshots.length ? shotStrip(app, app.screenshots) : null,
        el("h3", { text: "What it does" }),
        el("ul", { class: "features" }, list.map(function (f) { return el("li", { text: f }); })),
        app.needs ? el("p", { class: "detail-needs" }, [el("strong", { text: "Needs: " }), app.needs]) : null,
        el("ul", { class: "chips", "aria-label": "Platforms" }, (app.platform || []).map(function (p) { return el("li", { text: p }); })),
        appActions(app)
      ])
    ]));
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    close.focus();
  }

  var grid = document.getElementById("app-grid");
  APPS.forEach(function (a) { grid.appendChild(appCard(a)); });

  // Filters
  var filters = document.getElementById("filters");
  var filterNames = ["All"].concat(platforms);
  filterNames.forEach(function (name, i) {
    var count = name === "All" ? APPS.length : APPS.filter(function (a) {
      return (a.platform || []).indexOf(name) !== -1;
    }).length;
    var b = el("button", { type: "button", class: "filter", "aria-pressed": i === 0 ? "true" : "false", "data-filter": name }, [
      name, el("span", { class: "count", text: String(count) })
    ]);
    filters.appendChild(b);
  });
  filters.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    var f = btn.getAttribute("data-filter");
    filters.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", b === btn ? "true" : "false");
    });
    grid.querySelectorAll(".app-card").forEach(function (c) {
      var ps = c.getAttribute("data-platforms").split("|");
      c.hidden = !(f === "All" || ps.indexOf(f) !== -1);
    });
  });

  // Hero numbers
  function setCount(key, n, one, many) {
    var dt = document.querySelector('[data-count="' + key + '"]');
    if (!dt) return;
    dt.textContent = String(n);
    var dd = dt.nextElementSibling;
    if (dd) dd.textContent = (n === 1 ? one : many) + (ALL.every(function (a) { return a.status === "Beta"; }) ? " in beta" : "");
  }
  setCount("apps", APPS.length, "app", "apps");
  setCount("games", GAMES.length, "game", "games");

  /* ---------- Games: a teaser here, the full page is gaming.html ---------- */
  function gameTeaser(g) {
    var shot = (g.screenshots && g.screenshots[0]) || (g.screenshot ? { src: g.screenshot } : null);
    var newest = g.builds && g.builds.length ? g.builds[g.builds.length - 1] : null;
    var href = "gaming.html#app-" + g.id;
    return el("article", { class: "game game-teaser" }, [
      el("a", { class: "game-media", href: href, tabindex: "-1", "aria-hidden": "true" }, [
        el("figure", { class: "game-stage" }, [shot ? el("img", { src: shot.src, alt: "" }) : null])
      ]),
      el("div", { class: "game-info" }, [
        el("div", { class: "game-title" }, [
          el("img", { class: "game-logo", src: g.icon, alt: "", width: 88, height: 88 }),
          el("div", null, [
            el("h3", { text: g.name }),
            g.tagline ? el("p", { class: "game-tagline", text: g.tagline }) : null
          ])
        ]),
        el("div", { class: "game-meta" }, [
          el("span", { class: "status status-" + slug(g.status), text: g.status }),
          el("span", { class: "game-meta-item", text: g.category }),
          el("span", { class: "game-meta-item", text: (g.platform || []).join(" \u00b7 ") })
        ]),
        el("p", { class: "app-summary", text: g.summary }),
        newest ? el("p", { class: "game-newest" }, [
          el("span", { class: "newest-tag", text: "Newest build" }),
          newest.date + ": " + newest.title
        ]) : null,
        el("div", { class: "app-actions" }, [
          el("a", { class: "btn btn-gold", href: href, text: "See the game, its builds and screenshots" }),
          el("a", { class: "btn btn-ghost", href: "#contact", "data-topic": g.name, text: "Join the beta" })
        ])
      ])
    ]);
  }
  var gameList = document.getElementById("game-list");
  if (gameList) GAMES.forEach(function (g) { gameList.appendChild(gameTeaser(g)); });

  // Hero honeycomb of app icons
  var comb = document.getElementById("honeycomb");
  if (comb) {
    var icons = [{ icon: "assets/img/brand/rajmantech-mark.svg", name: "RajmanTech", brand: true }].concat(APPS, GAMES);
    icons.slice(0, 7).forEach(function (a, i) {
      comb.appendChild(el("div", { class: "cell cell-" + i + (a.brand ? " cell-brand" : ""), style: "--d:" + (i * 0.12) + "s" }, [
        el("img", { src: a.icon, alt: "" })
      ]));
    });
    for (var j = Math.min(icons.length, 7); j < 7; j++) {
      comb.appendChild(el("a", { class: "cell cell-" + j + " cell-next", href: "#apps", style: "--d:" + (j * 0.12) + "s", tabindex: "-1" }, [
        el("span", { text: "+" })
      ]));
    }
  }

  /* ---------- Contact ---------- */
  var c = SITE.contact || {};
  var list = document.getElementById("contact-list");
  function contactItem(kind, label, value, href) {
    if (!isSet(value)) return;
    list.appendChild(el("li", { class: "contact-item ci-" + kind }, [
      el("span", { class: "ci-label", text: label }),
      href ? el("a", { href: href, rel: "noopener", text: value }) : el("span", { class: "ci-value", text: value })
    ]));
  }
  contactItem("email", "Email", c.email, "mailto:" + c.email);
  contactItem("email", "App support", c.supportEmail, "mailto:" + c.supportEmail);
  contactItem("phone", "Phone", c.phone, "tel:" + String(c.phone || "").replace(/[^+0-9]/g, ""));
  contactItem("location", "Based in", c.location);
  contactItem("hours", "Hours", c.hours);
  if (SITE.links && isSet(SITE.links.github)) {
    contactItem("github", "GitHub", SITE.links.github.replace(/^https?:\/\//, ""), SITE.links.github);
  }

  var gh = document.getElementById("footer-github");
  if (gh) {
    if (SITE.links && isSet(SITE.links.github)) { gh.href = SITE.links.github; gh.target = "_blank"; }
    else gh.remove();
  }
  document.getElementById("year").textContent = String(new Date().getFullYear());

  // Topics for the form
  var topic = document.getElementById("cf-topic");
  ["General enquiry", "Work on site", "Custom app", "RajmanTech Gaming"].concat(ALL.map(function (a) { return a.name; }))
    .forEach(function (t) { topic.appendChild(el("option", { value: t, text: t })); });

  try {
    var handed = sessionStorage.getItem("rt-topic");
    if (handed) { topic.value = handed; sessionStorage.removeItem("rt-topic"); }
  } catch (e) {}

  // "Ask about early access" buttons pre-select the app in the form
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-topic]");
    if (a) topic.value = a.getAttribute("data-topic");
  });

  var form = document.getElementById("contact-form");
  var err = document.getElementById("cf-error");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements;
    var name = f["name"].value.trim(), email = f["email"].value.trim(), msg = f["message"].value.trim();
    var to = isSet(c.email) ? c.email : "";
    var problem = !name ? "Please add your name." :
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Please add a valid email address." :
      !msg ? "Please write a message." :
      !to ? "The contact address hasn't been set up yet." : "";
    if (problem) { err.textContent = problem; err.hidden = false; return; }
    err.hidden = true;
    var subject = "[RajmanTech] " + f["topic"].value + " - " + name;
    var body = msg + "\n\n--\n" + name + "\n" + email;
    window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
    nav.classList.toggle("open", !open);
  });
  nav.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("open");
    }
  });

  /* ---------- Header shadow on scroll ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
