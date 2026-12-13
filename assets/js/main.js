/* RajmanTech site: builds the app cards, filters and contact details from
   apps.js and site-config.js. You shouldn't need to edit this file to add an app. */
(function () {
  "use strict";

  var SITE = window.SITE || { contact: {}, links: {} };
  var ALL = (window.APPS || []).slice();
  var APPS = ALL.filter(function (a) { return a.section !== "gaming"; });
  var GAMES = ALL.filter(function (a) { return a.section === "gaming"; });

  var RT = window.RT;  // shared helpers, assets/js/ui.js
  var el = RT.el, slug = RT.slug, modelViewer = RT.modelViewer, shotRow = RT.shotRow;
  function appActions(app) { return RT.appActions(app, "#contact"); }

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
    actions.appendChild(el("a", { class: "btn btn-sm btn-ghost more-btn", href: RT.appPage(app), text: "More info" }));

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
    // Clicking anywhere on the card (except its buttons and 3D viewer) opens the app's page.
    card.addEventListener("click", function (e) {
      if (e.target.closest("a, button, .app-models")) return;  // screenshots open the page too
      location.href = RT.appPage(app);
    });
    return card;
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
