/* RajmanTech app page: app.html#<id> shows one app from apps.js in full.
   Everything comes from the app's block in apps.js, so a new app gets its page automatically. */
(function () {
  "use strict";

  var RT = window.RT, el = RT.el, slug = RT.slug;
  var APPS = (window.APPS || []).filter(function (a) { return a.section !== "gaming"; });
  var root = document.getElementById("app-root");

  function find(id) {
    for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) return APPS[i];
    return null;
  }

  function otherApps(current) {
    var others = APPS.filter(function (a) { return a !== current; });
    if (!others.length) return null;
    return el("section", { class: "section ap-others" }, [
      el("div", { class: "wrap" }, [
        el("h2", { class: "ap-h", text: current ? "More RajmanTech apps" : "RajmanTech apps" }),
        el("ul", { class: "ap-other-grid" }, others.map(function (a) {
          return el("li", null, [
            el("a", { class: "ap-other", href: RT.appPage(a) }, [
              el("img", { src: a.icon, alt: "", width: 48, height: 48 }),
              el("span", null, [el("strong", { text: a.name }), el("span", { text: a.category })])
            ])
          ]);
        }))
      ])
    ]);
  }

  function render() {
    var app = find(location.hash.slice(1));
    root.textContent = "";
    window.scrollTo(0, 0);

    if (!app) {  // no or unknown #id: list the apps
      document.title = "RajmanTech apps";
      root.appendChild(el("section", { class: "ap-hero" }, [el("div", { class: "wrap" }, [
        el("a", { class: "ap-back", href: "index.html#apps", text: "← All apps" }),
        el("h1", { class: "ap-name", text: "Choose an app" })
      ])]));
      root.appendChild(otherApps(null));
      return;
    }

    document.title = app.name + ": " + app.category + " app by RajmanTech";
    var shots = app.screenshots || [];
    var models = app.models || [];
    var list = app.more && app.more.length ? app.more : (app.features || []);

    root.appendChild(el("section", { class: "ap-hero" }, [
      el("div", { class: "wrap" }, [
        el("a", { class: "ap-back", href: "index.html#apps", text: "← All apps" }),
        el("div", { class: "ap-head" }, [
          el("img", { class: "ap-icon", src: app.icon, alt: "", width: 96, height: 96 }),
          el("div", null, [
            el("h1", { class: "ap-name", text: app.name }),
            el("div", { class: "ap-meta" }, [
              el("span", { class: "status status-" + slug(app.status), text: app.status }),
              el("span", { class: "game-meta-item", text: app.category }),
              el("span", { class: "game-meta-item", text: (app.platform || []).join(" · ") })
            ])
          ])
        ]),
        el("p", { class: "ap-lede", text: app.summary }),
        RT.appActions(app, "index.html#contact")
      ])
    ]));

    if (app.video) {
      root.appendChild(el("section", { class: "ap-media", id: "video" }, [el("div", { class: "wrap" }, [
        el("h2", { class: "ap-h", text: "Watch how it works" }), RT.videoBlock(app.video)
      ])]));
    }

    // The demo: the real app in a walled-off frame where it can run, otherwise the drawn demo.
    // (The Claude-hosted copy of the site can't load map tiles, so it sets SITE.claudePage and uses the drawn one.)
    var demo = app.demo && window.RTDemos && window.RTDemos[app.demo];
    var frameSrc = app.demoFrame && !(window.SITE && window.SITE.claudePage) ? app.demoFrame : null;
    if (frameSrc || demo) {
      var demoHost = el("div", { class: "ap-demo" });
      var webLink = (app.links || []).filter(function (l) { return /on the web/i.test(l.label); })[0];
      var webA = webLink ? el("a", { href: webLink.url, rel: "noopener", target: "_blank", text: "Open " + app.name + " on the web" }) : null;
      var note = frameSrc ?
        ["This is the real " + app.name + ", running a made-up sample site in a Dublin park. Try anything: nothing is saved, and it can't see or change anyone's own sites.",
          webA ? " " : null, webA, webA ? " to use it for your own sites." : null] :
        ["A working demo with made-up sample data. Nothing you do here is saved.",
          webA ? " " : null, webA, webA ? " for live satellite maps, your own sites and reports." : null];
      root.appendChild(el("section", { class: "ap-media", id: "demo" }, [el("div", { class: "wrap" }, [
        el("h2", { class: "ap-h", text: "Try it here" }),
        el("p", { class: "ap-demo-note" }, note),
        demoHost
      ])]));
      if (frameSrc) {
        demoHost.appendChild(el("iframe", {
          class: "ap-frame", src: frameSrc, title: app.name + " demo with a sample site", loading: "lazy",
          // No allow-same-origin: the demo gets an origin of its own, so it can never reach a real SurveyMap's data.
          sandbox: "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads",
          allow: "clipboard-write; fullscreen"
        }));
        demoHost.appendChild(el("p", { class: "ap-frame-tip" }, [
          "Tip: tap a pin to see its devices, try the Links, Zones and Site tabs, or create a report from the Data tab. ",
          el("a", { href: frameSrc, target: "_blank", rel: "noopener", text: "Open the demo full screen" })
        ]));
      } else {
        demo(demoHost, el);
      }
    }

    if (models.length) {
      root.appendChild(el("section", { class: "ap-media" }, [el("div", { class: "wrap" }, [
        el("h2", { class: "ap-h", text: "Example scans" }),
        RT.modelViewer(app, models)
      ])]));
    }
    if (shots.length) {
      root.appendChild(el("section", { class: "ap-media" }, [el("div", { class: "wrap" }, [
        el("h2", { class: "ap-h", text: "Screenshots" }),
        RT.shotStrip(app, shots)
      ])]));
    }

    root.appendChild(el("section", { class: "section ap-body" }, [
      el("div", { class: "wrap ap-cols" }, [
        el("div", { class: "ap-about" }, (app.about && app.about.length ? app.about : [app.summary]).map(function (t) {
          return el("p", { text: t });
        }).concat([
          app.needs ? el("p", { class: "detail-needs" }, [el("strong", { text: "Needs: " }), app.needs]) : null
        ])),
        el("div", null, [
          el("h2", { class: "ap-h", text: "What it does" }),
          el("ul", { class: "features" }, list.map(function (f) { return el("li", { text: f }); }))
        ])
      ])
    ]));

    root.appendChild(el("section", { class: "section ap-cta" }, [el("div", { class: "wrap" }, [
      el("div", { class: "app-next" }, [
        el("div", { class: "hex-outline", "aria-hidden": "true", text: "+" }),
        el("div", null, [
          el("h3", { text: "Want to try " + app.name + "?" }),
          el("p", null, [
            "Downloads are by invitation while the apps are in beta. ",
            el("a", { href: "index.html#contact", "data-topic": app.name, text: "Ask about early access" }),
            " and I'll send it to you."
          ])
        ])
      ])
    ])]));

    root.appendChild(otherApps(app));
  }

  render();
  window.addEventListener("hashchange", render);

  // "Ask about early access" opens the contact form on the home page with this app picked.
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
})();
