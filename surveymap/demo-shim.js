/* SurveyMap demo: runs the real SurveyMap on a made-up sample site (demo-site.js), walled off from real data.
   Loaded first in demo.html, before SurveyMap's own scripts:
   - localStorage and sessionStorage are replaced by in-memory copies, so nothing is read from or saved to the browser;
   - there is no IndexedDB, so photos and files stay in memory too (SurveyMap falls back to memory by itself);
   - no service worker is registered;
   - the visitor is signed in as "Demo engineer".
   The website also loads demo.html in a sandboxed frame, which gives it an origin of its own as a second wall. */
(function () {
  "use strict";

  function memoryStorage(seed) {
    var data = Object.create(null);
    Object.keys(seed).forEach(function (k) { data[k] = String(seed[k]); });
    var api = {
      getItem: function (k) { k = String(k); return k in data ? data[k] : null; },
      setItem: function (k, v) { data[String(k)] = String(v); },
      removeItem: function (k) { delete data[String(k)]; },
      clear: function () { Object.keys(data).forEach(function (k) { delete data[k]; }); },
      key: function (i) { var ks = Object.keys(data); return i >= 0 && i < ks.length ? ks[i] : null; }
    };
    return new Proxy(api, {
      get: function (t, p) {
        if (p === "length") return Object.keys(data).length;
        if (p in t) return t[p];
        return typeof p === "string" && p in data ? data[p] : undefined;
      },
      set: function (t, p, v) { data[String(p)] = String(v); return true; },
      deleteProperty: function (t, p) { delete data[String(p)]; return true; },
      has: function (t, p) { return p in t || p in data; },
      ownKeys: function () { return Object.keys(data); },
      getOwnPropertyDescriptor: function (t, p) {
        return p in data ? { value: data[p], writable: true, enumerable: true, configurable: true } : undefined;
      }
    });
  }

  function replace(obj, name, value) {
    try { Object.defineProperty(obj, name, { configurable: true, get: function () { return value; } }); } catch (e) {}
  }

  var auth = JSON.stringify({ user: "admin", name: "Demo engineer" });
  var local = memoryStorage({ sitepinmap: JSON.stringify(window.SM_DEMO_STATE || {}), smAuth: auth });
  var session = memoryStorage({ smAuth: auth });
  replace(window, "localStorage", local);
  replace(window, "sessionStorage", session);
  replace(window, "indexedDB", undefined);
  replace(navigator, "serviceWorker", { register: function () { return Promise.reject(new Error("No service worker in the demo")); } });

  // If this browser refused any of the swaps, stop here, before SurveyMap's own code runs,
  // rather than let the demo touch the browser's real storage.
  var walled = false;
  try { walled = window.localStorage === local && window.sessionStorage === session && window.indexedDB === undefined; } catch (e) {}
  if (!walled) {
    document.write('<p style="font:16px system-ui,sans-serif;padding:24px">Sorry, the SurveyMap demo can’t run safely in this browser.</p><plaintext style="display:none">');
    return;
  }

  // A small, always-visible reminder that this is the demo.
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = "Demo · nothing is saved";
    b.setAttribute("aria-hidden", "true");
    b.style.cssText = "position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:100000;pointer-events:none;" +
      "background:rgba(11,23,36,.86);color:#fff;font:600 12px/1 system-ui,sans-serif;padding:6px 10px;border-radius:999px;letter-spacing:.02em";
    document.body.appendChild(b);
  });
})();
