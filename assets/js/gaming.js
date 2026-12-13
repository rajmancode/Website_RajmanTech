/* RajmanTech Gaming page: builds each game's section from apps.js (entries with section: "gaming").
   Screenshots, building renders and development stages all come from the game's block there. */
(function () {
  "use strict";

  var GAMES = (window.APPS || []).filter(function (a) { return a.section === "gaming"; });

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
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-"); }

  function gallery(g) {
    var shots = g.screenshots || [];
    if (!shots.length) return null;
    var main = el("img", { src: shots[0].src, alt: g.name + " screenshot: " + (shots[0].caption || "") });
    var cap = el("figcaption", { text: shots[0].caption || "" });
    var stage = el("figure", { class: "game-stage gp-stage" }, [main, cap]);
    var thumbs = el("div", { class: "game-thumbs", role: "group", "aria-label": g.name + " screenshots" });
    shots.forEach(function (sh, i) {
      var t = el("button", { type: "button", class: "game-thumb", "aria-pressed": i === 0 ? "true" : "false", "aria-label": "Show screenshot " + (i + 1) }, [
        el("img", { src: sh.src, alt: "", loading: "lazy" })
      ]);
      t.addEventListener("click", function () {
        main.src = sh.src; main.alt = g.name + " screenshot: " + (sh.caption || ""); cap.textContent = sh.caption || "";
        thumbs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b === t ? "true" : "false"); });
      });
      thumbs.appendChild(t);
    });
    return el("div", { class: "game-media gp-media" }, [stage, shots.length > 1 ? thumbs : null]);
  }

  function timeline(g) {
    var builds = g.builds || [];
    if (!builds.length) return null;
    var last = builds.length - 1;
    return el("section", { class: "gp-block" }, [
      el("h3", { class: "gp-h", text: "From the first map to the newest build" }),
      el("ol", { class: "timeline" }, builds.map(function (b, i) {
        return el("li", { class: i === last ? "is-newest" : "" }, [
          el("p", { class: "tl-date" }, [
            el("span", { text: "Stage " + (i + 1) + " · " + b.date }),
            i === last ? el("span", { class: "newest-tag", text: "Newest build" }) : null
          ]),
          el("h4", { text: b.title }),
          el("ul", { class: "features features-gold" }, (b.points || []).map(function (p) { return el("li", { text: p }); }))
        ]);
      }))
    ]);
  }

  function buildings(g) {
    var list = g.buildings || [];
    if (!list.length) return null;
    return el("section", { class: "gp-block" }, [
      el("h3", { class: "gp-h", text: "Buildings of " + g.name }),
      el("p", { class: "gp-note", text: "Rendered from the game's own 3D models, as they appear in the build menu." }),
      el("ul", { class: "bld-grid" }, list.map(function (b) {
        return el("li", null, [el("img", { src: b.src, alt: "", width: 192, height: 192, loading: "lazy" }), el("span", { text: b.name })]);
      }))
    ]);
  }

  function gameSection(g) {
    var builds = g.builds || [];
    var newest = builds.length ? builds[builds.length - 1] : null;
    return el("section", { class: "section gp-game", id: "app-" + g.id }, [
      el("div", { class: "wrap" }, [
        el("div", { class: "gp-top" }, [
          el("div", { class: "game-title" }, [
            el("img", { class: "game-logo", src: g.icon, alt: "", width: 88, height: 88 }),
            el("div", null, [
              el("h2", { class: "gp-name", text: g.name }),
              g.tagline ? el("p", { class: "game-tagline", text: g.tagline }) : null
            ])
          ]),
          el("div", { class: "game-meta" }, [
            el("span", { class: "status status-" + slug(g.status), text: g.status }),
            el("span", { class: "game-meta-item", text: g.category }),
            el("span", { class: "game-meta-item", text: (g.platform || []).join(" · ") }),
            newest ? el("span", { class: "game-meta-item", text: "Newest build: " + newest.date }) : null
          ])
        ]),
        gallery(g),
        g.video && window.RT ? el("section", { class: "gp-block gp-video" }, [el("h3", { class: "gp-h", text: "Watch " + g.name }), window.RT.videoBlock(g.video)]) : null,
        el("div", { class: "gp-cols" }, [
          el("div", { class: "gp-about" }, (g.about && g.about.length ? g.about : [g.summary]).map(function (t) { return el("p", { text: t }); }).concat([
            g.needs ? el("p", { class: "detail-needs" }, [el("strong", { text: "Needs: " }), g.needs]) : null,
            el("div", { class: "app-actions" }, [
              el("a", { class: "btn btn-gold", href: "index.html#contact", "data-topic": g.name, text: "Join the beta" })
            ])
          ])),
          el("div", null, [
            el("h3", { class: "gp-h", text: "In the game" }),
            el("ul", { class: "features features-gold" }, (g.features || []).concat(g.more || []).map(function (f) { return el("li", { text: f }); }))
          ])
        ]),
        buildings(g),
        timeline(g)
      ])
    ]);
  }

  var host = document.getElementById("games");
  GAMES.forEach(function (g) { host.appendChild(gameSection(g)); });

  // "Join the beta" opens the contact form on the home page with the game already picked.
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-topic]");
    if (a) { try { sessionStorage.setItem("rt-topic", a.getAttribute("data-topic")); } catch (err) {} }
  });

  document.getElementById("year").textContent = String(new Date().getFullYear());

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");
  toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
    nav.classList.toggle("open", !open);
  });

  var header = document.querySelector(".site-header");
  function onScroll() { header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Arriving at gaming.html#app-logiheim: scroll to it once it exists.
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView();
  }
})();
