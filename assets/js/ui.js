/* RajmanTech site: helpers shared by the home page (main.js) and the app pages (app-page.js). */
(function () {
  "use strict";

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

  // 3D models (e.g. ScanMesh scans): a viewer you can spin and zoom, with buttons to switch model.
  var MODEL_VIEWER = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";
  // On the Claude-hosted copy of the site, .glb files are stored as assets: SITE.assetMap
  // (site-config.js) maps each file path to its asset url. Elsewhere the path is used as is.
  function assetUrl(src) { var S = window.SITE || {}; return (S.assetMap && S.assetMap[src]) || src; }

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

  // contactHref: "#contact" on the home page, "index.html#contact" elsewhere.
  function appActions(app, contactHref) {
    var actions = el("div", { class: "app-actions" });
    var links = app.links || [];
    var hasPrimary = links.some(function (l) { return l.primary; });
    if (!hasPrimary) {
      actions.appendChild(el("a", {
        class: "btn btn-sm btn-primary",
        href: contactHref || "index.html#contact", "data-topic": app.name,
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

  // A YouTube video (privacy-enhanced embed). Claude-hosted pages can't show other sites in a frame, so they get a link.
  function videoBlock(v) {
    var url = "https://www.youtube.com/watch?v=" + encodeURIComponent(v.id);
    if (window.SITE && window.SITE.claudePage) {
      return el("p", { class: "ap-video-link" }, [el("a", { href: url, target: "_blank", rel: "noopener", text: "\u25B6 Watch \u201c" + v.title + "\u201d on YouTube" })]);
    }
    return el("div", { class: "ap-video" }, [el("iframe", {
      src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.id) + "?rel=0",
      title: v.title, loading: "lazy", allowfullscreen: "",
      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
      referrerpolicy: "strict-origin-when-cross-origin"
    })]);
  }

  // Each app has its own page: app.html#<id>
  function appPage(app) { return "app.html#" + app.id; }

  window.RT = { el: el, slug: slug, assetUrl: assetUrl, modelViewer: modelViewer, shotRow: shotRow, shotStrip: shotStrip, appActions: appActions, appPage: appPage, videoBlock: videoBlock };
})();
