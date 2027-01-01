/* Barbariq stats page. Reads data/games.json, data/versions.json and data/config.json and fills the page.
   Ratings use OpenSkill (Weng-Lin, Bradley-Terry), like Beyond All Reason. They appear once games carry
   the players' ratings (tools/bar-ai/update.py reads them from the replays); until then the page shows
   results and win rates only. You shouldn't need to edit this file to update the stats. */
{
  const MU0 = 25, SIG0 = 25 / 3, BETA = 25 / 6, KAPPA = 0.0001;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ok = (x) => x != null && !isNaN(x);
  const pct = (x) => (ok(x) ? Math.round(x * 100) + "%" : "–");
  const r1 = (x) => (ok(x) ? x.toFixed(1) : "–");
  const sign = (x) => (ok(x) ? (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(1) : "–");
  const signPct = (x) => (ok(x) ? (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(Math.round(x * 100)) + " pts" : "–");
  const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const when = (iso) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const mins = (s) => (ok(s) && s > 0 ? Math.round(s / 60) + " min" : "–");
  const median = (xs) => { const a = xs.filter(ok).sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : null; };
  const rated = (p) => ({ mu: p.rating ?? MU0, s2: (p.uncertainty ?? SIG0) ** 2 });
  const humans = (list) => (list || []).filter((p) => !p.ai);
  const vsPeople = (g) => (g.vs || "people") === "people";
  const counted = (g) => g.result === "win" || g.result === "loss";
  const won = (g) => g.result === "win";
  const verName = (v) => (!v || v === "unknown" ? "Not recorded" : "v" + v);
  const RESULT = { win: "Won", loss: "Lost", unknown: "Not finished", short: "Under 5 min" };

  function winProb(a, b) {
    const c = Math.sqrt(a.s2 + b.s2 + 2 * BETA * BETA);
    return { p: 1 / (1 + Math.exp((b.mu - a.mu) / c)), c };
  }
  const side = (list) => list.reduce((t, p) => ({ mu: t.mu + p.mu, s2: t.s2 + p.s2 }), { mu: 0, s2: 0 });
  // A game can be rated when every person in it has a rating from the replay.
  const ratable = (g) => vsPeople(g) && humans(g.opponents).length > 0 &&
    humans(g.opponents).concat(humans(g.teammates)).every((p) => ok(p.rating));

  // ---------- rate the games against people, in order ----------
  function rate(games) {
    let ai = { mu: MU0, s2: SIG0 * SIG0 }, n = 0;
    for (const g of games) {
      g.pre = { mu: ai.mu, sig: Math.sqrt(ai.s2) };
      g.pAI = null;
      if (ratable(g)) {
        const k = g.aiSlots || 1;
        const aiSide = side([...Array(k)].map(() => ai).concat(humans(g.teammates).map(rated)));
        const { p, c } = winProb(aiSide, side(humans(g.opponents).map(rated)));
        g.pAI = p;
        g.aiSide = aiSide;
        if (counted(g)) {
          const s = won(g) ? 1 : 0;
          const omega = (aiSide.s2 / c) * (s - p);
          const delta = (Math.sqrt(aiSide.s2) / c) * (aiSide.s2 / (c * c)) * p * (1 - p);
          const share = (k * ai.s2) / aiSide.s2;
          ai = { mu: ai.mu + share * omega, s2: ai.s2 * Math.max(1 - share * delta, KAPPA) };
          n++;
        }
      }
      g.post = { mu: ai.mu, sig: Math.sqrt(ai.s2) };
    }
    return { ai, n };
  }

  // The rating one player would need for their results against Barbariq to match the prediction.
  function expectedRating(entries) {
    // Damped: two extra games at the predicted result, so one surprise in an 8 v 8 doesn't run away.
    const n = entries.length, wins = entries.reduce((t, e) => t + e.won, 0);
    const pBar = entries.reduce((t, e) => t + winProb(side(e.mates.concat([e.me])), e.aiSide).p, 0) / n;
    const target = ((wins + 2 * pBar) / (n + 2)) * n;
    const expWins = (r) => entries.reduce((t, e) => t + winProb(side(e.mates.concat([{ mu: r, s2: e.me.s2 }])), e.aiSide).p, 0);
    let lo = 0, hi = 60;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (expWins(mid) < target) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  // ---------- load ----------
  const load = (f) => fetch("data/" + f, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  Promise.all([load("games.json"), load("versions.json").catch(() => ({})), load("config.json").catch(() => ({})), load("bonus_ratings.json").catch(() => null)])
    .then(([gd, vd, cfg, br]) => { start(gd, vd, cfg); if (br && Array.isArray(br.per_bonus)) worth(br); })
    .catch((e) => { $("kpis").innerHTML = '<p class="load-error">The stats couldn\'t be loaded (' + esc(e.message) + "). Open this page through the web server, not as a file.</p>"; });

  let RATED = false, CURRENT = null, HAS_BONUS = false;
  const bonusTxt = (b) => (ok(b) ? (b > 0 ? "+" : "") + b + "%" : "–");

  function start(gd, vd, cfg) {
    const games = (gd.games || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const { ai, n } = rate(games);
    RATED = n > 0; CURRENT = ai;
    HAS_BONUS = games.some((g) => ok(g.aiBonus));
    $("settings").hidden = !HAS_BONUS;
    const seen = [...new Set((vd.versions || []).map((v) => v.version).concat(games.map((g) => g.aiVersion || "unknown")))];
    const notes = new Map((vd.versions || []).map((v) => [v.version, v]));
    const versions = seen.map((v) => ({
      version: v,
      firstSeen: (notes.get(v) || {}).firstSeen || (games.find((g) => (g.aiVersion || "unknown") === v) || {}).date || "",
      notes: (notes.get(v) || {}).notes || "",
    })).sort((a, b) => a.firstSeen.localeCompare(b.firstSeen));

    const name = cfg.displayName || "Barbariq";
    $("ai-name").textContent = name;
    if (cfg.description) $("ai-desc").textContent = cfg.description;
    if (gd.updated) $("updated").textContent = "Updated " + when(gd.updated);
    $("sample-note").hidden = !gd.sample;
    $("rating-note").hidden = RATED || !!gd.sample;

    $("f-version").innerHTML = '<option value="all">All versions</option>' +
      versions.slice().reverse().map((v) => `<option value="${esc(v.version)}">${esc(verName(v.version))}</option>`).join("");

    let shown = 25;
    const state = { version: "all", period: "all", against: "people" };
    const base = () => {
      const now = Math.max(Date.now(), games.length ? new Date(games[games.length - 1].date).getTime() : 0);
      const since = state.period === "all" ? -Infinity : now - state.period * 864e5;
      return games.filter((g) => (state.version === "all" || (g.aiVersion || "unknown") === state.version) && new Date(g.date).getTime() >= since);
    };
    const filtered = () => base().filter((g) => state.against === "all" || (state.against === "people") === vsPeople(g));

    function render() {
      const all = base(), gs = filtered();
      $("filter-count").textContent = gs.length + " game" + (gs.length === 1 ? "" : "s");
      renderKpis(gs, all, versions);
      renderChart(games, versions, gs);
      renderPlayers(gs, cfg.minGamesForPlayerTable || 1);
      renderMaps(gs);
      if (HAS_BONUS) renderSettings(gs);
      renderVersions(gs, versions, state);
      renderGames(gs, shown, name);
    }
    ["f-version", "f-period", "f-against"].forEach((id) => $(id).addEventListener("change", (e) => {
      state[id.slice(2)] = e.target.value; shown = 25; render();
    }));
    $("player-search").addEventListener("input", filterPlayers);
    $("more-players").addEventListener("click", () => { allPlayers = true; filterPlayers(); });
    $("more-games").addEventListener("click", () => { shown += 25; renderGames(filtered(), shown, name); });
    let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => renderChart(games, versions, filtered()), 120); });
    render();
  }

  // ---------- key figures ----------
  function record(gs) {
    const dec = gs.filter(counted), w = dec.filter(won).length;
    return { dec, w, l: dec.length - w, rate: dec.length ? w / dec.length : null,
      unfinished: gs.filter((g) => g.result === "unknown").length, short: gs.filter((g) => g.result === "short").length,
      medWin: median(dec.filter(won).map((g) => g.durationSec)) };
  }
  function renderKpis(gs, all, versions) {
    const r = record(gs);
    const ratedDec = r.dec.filter((g) => ok(g.pAI));
    const exp = ratedDec.length ? ratedDec.reduce((t, g) => t + g.pAI, 0) / ratedDec.length : null;
    const people = new Set(gs.flatMap((g) => humans(g.opponents).map((o) => o.name)));
    const vsAI = record(all.filter((g) => !vsPeople(g)));
    const latest = versions.length ? versions[versions.length - 1].version : null;
    const tiles = [
      ["Win %", pct(r.rate), `${r.w} won · ${r.l} lost`, "big"],
      RATED ? ["Rating", r1(CURRENT.mu), "± " + r1(Math.sqrt(CURRENT.s2)) + " uncertainty"]
            : ["Rating", "Not yet", "needs players' ratings from the replays"],
      ["Expected win %", pct(exp), exp == null ? "appears with ratings" : "from ratings before each game"],
      ["Median time to win", mins(r.medWin), "game time"],
      ["Games", String(gs.length), people.size + " different " + (people.size === 1 ? "person" : "people")],
      ["Not counted", String(r.unfinished + r.short), `${r.unfinished} not finished · ${r.short} under 5 min`],
      ["Against the Barbarian AI", pct(vsAI.rate), `${vsAI.w}–${vsAI.l} · test matches`],
      ["Current version", verName(latest), versions.length + " version" + (versions.length === 1 ? "" : "s") + " so far"],
    ];
    $("kpis").innerHTML = tiles.map(([k, v, s, cls]) =>
      `<div class="kpi ${cls || ""}"><p class="k">${esc(k)}</p><p class="v">${esc(v)}</p><p class="s">${esc(s)}</p></div>`).join("");
  }

  // ---------- chart: rating when there are ratings, running win % until then ----------
  function renderChart(all, versions, gs) {
    const svg = $("chart"), tip = $("chart-tip");
    const W = svg.clientWidth || 800, H = Math.max(240, Math.min(380, W * 0.42));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    const useRating = RATED && gs.some(vsPeople);
    const list = useRating ? all.filter(vsPeople) : gs.filter(counted);
    $("chart-title").textContent = useRating ? "Rating over time" : "Win % over time";
    $("chart-sub").textContent = useRating
      ? "Barbariq's rating after every game against people. The shaded band is the uncertainty; dashed lines mark new versions."
      : "Barbariq's win % so far after each counted game in this selection, with each win and loss marked. Ratings appear here once they're imported from the replays.";
    if (!list.length) { svg.innerHTML = `<text class="axis" x="${W / 2}" y="${H / 2}" text-anchor="middle">No counted games for this selection.</text>`; return; }

    const pad = { l: 44, r: 14, t: 18, b: 28 };
    let pts, lo, hi, step, fmt;
    if (useRating) {
      pts = [{ i: 0, v: list[0].pre.mu, sig: list[0].pre.sig, g: null }].concat(list.map((g, i) => ({ i: i + 1, v: g.post.mu, sig: g.post.sig, g })));
      lo = Math.floor(Math.min(...pts.map((p) => p.v - p.sig)) / 5) * 5;
      hi = Math.ceil(Math.max(...pts.map((p) => p.v + p.sig)) / 5) * 5;
      step = 5; fmt = (v) => v;
    } else {
      let w = 0;
      pts = list.map((g, i) => { w += won(g); return { i: i + 1, v: w / (i + 1), g }; });
      lo = 0; hi = 1; step = 0.25; fmt = (v) => Math.round(v * 100) + "%";
    }
    const n = pts[pts.length - 1].i, i0 = pts[0].i;
    const x = (i) => pad.l + ((i - i0) / (n - i0 || 1)) * (W - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
    let out = "";
    for (let v = lo; v <= hi + 1e-9; v += step) out += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    const label = (g) => verName(g.aiVersion);
    let prev = null, lastLabelEnd = -Infinity;
    pts.forEach((p) => {
      if (!p.g) return;
      const l = label(p.g);
      if (l !== prev && (prev !== null || versions.length > 1)) {
        const vx = x(prev === null ? p.i : p.i - 0.5);
        out += `<line class="vline" x1="${vx}" x2="${vx}" y1="${pad.t}" y2="${H - pad.b}"><title>${esc(l)}</title></line>`;
        if (vx > lastLabelEnd + 4 && vx + 4 + l.length * 7 < W) {  // skip labels that would overlap
          out += `<text class="vlabel" x="${vx + 4}" y="${pad.t + 10}">${esc(l)}</text>`;
          lastLabelEnd = vx + 4 + l.length * 7;
        }
      }
      prev = l;
    });
    if (useRating) {
      const band = pts.map((p) => `${x(p.i)},${y(p.v + p.sig)}`).join(" ") + " " + pts.slice().reverse().map((p) => `${x(p.i)},${y(p.v - p.sig)}`).join(" ");
      out += `<polygon class="band" points="${band}"/>`;
    }
    out += `<polyline class="line" points="${pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")}"/>`;
    if (!useRating && pts.length <= 300) out += pts.map((p) => `<circle class="mark ${p.g.result}" cx="${x(p.i)}" cy="${y(p.v)}" r="3"/>`).join("");
    out += `<text class="axis" x="${pad.l}" y="${H - 8}">Game ${i0 || 1}</text><text class="axis" x="${W - pad.r}" y="${H - 8}" text-anchor="end">Game ${n}</text>`;
    out += `<circle class="dot" id="chart-dot" r="5" cx="-10" cy="-10"/>`;
    svg.innerHTML = out;
    const dot = svg.querySelector("#chart-dot");
    svg.onpointermove = (e) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const want = i0 + Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - i0));
      const p = pts.find((q) => q.i === Math.max(1, Math.min(n, want)));
      if (!p || !p.g) return;
      const g = p.g;
      dot.setAttribute("cx", x(p.i)); dot.setAttribute("cy", y(p.v));
      const opp = humans(g.opponents).length ? humans(g.opponents).length + " people" : g.opponents.length + "× " + (g.opponents[0] || {}).name;
      tip.hidden = false;
      tip.innerHTML = `<b>Game ${p.i}</b> · ${esc(day(g.date))}<br>${esc(g.map)}<br>${g.aiSlots || 1} Barbariq v ${esc(opp)}<br>` +
        `<span class="${g.result}">${RESULT[g.result]}</span> · ` + (useRating ? `rating ${r1(p.v)} (${sign(g.post.mu - g.pre.mu)})` : `win % so far ${pct(p.v)}`);
      const tx = (x(p.i) / W) * rect.width;
      tip.style.left = Math.min(rect.width - 230, Math.max(0, tx - 110)) + "px";
      tip.style.top = Math.max(0, (y(p.v) / H) * rect.height - 120) + "px";
    };
    svg.onpointerleave = () => { tip.hidden = true; dot.setAttribute("cx", -10); };
  }

  // ---------- sortable table ----------
  function table(el, cols, rows, sortKey, desc = true, limit = Infinity) {
    let key = sortKey, down = desc;
    const val = (v) => (v == null || (typeof v === "number" && isNaN(v)) ? null : v);
    function draw() {
      const sorted = rows.slice().sort((a, b) => {
        const va = val(a[key]), vb = val(b[key]);
        let c = va == null && vb == null ? 0 : va == null ? -1 : vb == null ? 1 : typeof va === "string" ? va.localeCompare(vb) : va - vb;
        if (!c) c = (a.games || 0) - (b.games || 0);
        return down ? -c : c;
      });
      el.innerHTML = "<thead><tr>" + cols.map((c) =>
        `<th scope="col" class="${c.num ? "num" : ""}"><button type="button" data-k="${c.k}" aria-sort="${c.k === key ? (down ? "descending" : "ascending") : "none"}" title="${esc(c.h || "")}">${esc(c.t)}${c.k === key ? (down ? " ↓" : " ↑") : ""}</button></th>`).join("") +
        "</tr></thead><tbody>" + (sorted.length ? sorted.slice(0, limit).map((r) => "<tr>" + cols.map((c) =>
          `<td class="${c.num ? "num" : ""}">${c.f ? c.f(r) : esc(r[c.k])}</td>`).join("") + "</tr>").join("")
          : `<tr><td colspan="${cols.length}" class="empty">No games for this selection.</td></tr>`) + "</tbody>";
      el.querySelectorAll("th button").forEach((b) => b.addEventListener("click", () => {
        const k = b.getAttribute("data-k");
        if (k === key) down = !down; else { key = k; down = true; }
        draw();
      }));
    }
    draw();
  }
  const bar = (v, cls = "") => (ok(v) ? `<span class="pbar ${cls}"><span style="width:${Math.round(v * 100)}%"></span></span>${pct(v)}` : "–");
  const diffCls = (d) => (!ok(d) ? "" : d > 0.05 ? "up" : d < -0.05 ? "down" : "");

  // ---------- players ----------
  let playerRows = [], allPlayers = false;
  function renderPlayers(gs, minGames) {
    const by = new Map();
    for (const g of gs.filter(vsPeople)) {
      const hs = humans(g.opponents);
      for (const o of hs) {
        const e = by.get(o.name) || { name: o.name, all: 0, dec: [], wins: [], last: null };
        e.all++;
        if (counted(g)) {
          e.dec.push({ won: won(g) ? 0 : 1, p: ok(g.pAI) ? 1 - g.pAI : null, me: rated(o), mates: hs.filter((m) => m !== o).map(rated), aiSide: g.aiSide });
          if (won(g)) e.wins.push(g.durationSec);
        }
        if (ok(o.rating)) e.last = o;
        by.set(o.name, e);
      }
    }
    playerRows = [...by.values()].filter((e) => e.all >= minGames).map((e) => {
      const n = e.dec.length, w = e.dec.reduce((t, x) => t + x.won, 0);
      const withP = e.dec.filter((x) => ok(x.p));
      const expP = withP.length ? withP.reduce((t, x) => t + x.p, 0) / withP.length : null;
      return {
        name: e.name, games: e.all, counted: n, wins: w, losses: n - w, winp: n ? w / n : null, expp: expP,
        diff: n && ok(expP) ? w / n - expP : null, notcounted: e.all - n,
        aiwin: median(e.wins), rating: e.last ? e.last.rating : null,
        expr: withP.length ? expectedRating(withP) : null,
        nextp: e.last && RATED ? 1 - winProb(CURRENT, rated(e.last)).p : null, few: n < 3,
      };
    });
    allPlayers = false;
    filterPlayers();
  }
  function filterPlayers() {
    const q = $("player-search").value.trim().toLowerCase();
    table($("t-players"), [
      { k: "name", t: "Player", f: (r) => `<b>${esc(r.name)}</b>` },
      { k: "games", t: "Games", num: true, h: "All games against Barbariq, counted or not" },
      { k: "wins", t: "Beat Barbariq", num: true, f: (r) => `${r.wins} of ${r.counted}`, h: "Counted games the player's side won" },
      { k: "winp", t: "Win %", num: true, f: (r) => bar(r.winp, "h") },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "diff", t: "Vs expected", num: true, f: (r) => `<span class="${diffCls(r.diff)}">${signPct(r.diff)}</span>` },
      { k: "rating", t: "Current rating", num: true, f: (r) => r1(r.rating) },
      { k: "expr", t: "Expected rating", num: true, f: (r) => (r.expr >= 59.9 ? "60+" : r.expr <= 0.1 ? "0" : r1(r.expr)) + (ok(r.expr) && r.few ? '<span class="few" title="Fewer than 3 counted games">*</span>' : "") },
      { k: "aiwin", t: "Barbariq's time to win", num: true, f: (r) => mins(r.aiwin), h: "Median game time of Barbariq's wins against this player" },
      { k: "notcounted", t: "Not counted", num: true, h: "Not finished or under 5 minutes" },
    ], playerRows.filter((r) => !q || r.name.toLowerCase().includes(q)), "wins", true, q || allPlayers ? Infinity : 25);
    const more = $("more-players");
    more.hidden = !!q || allPlayers || playerRows.length <= 25;
    more.textContent = "Show all " + playerRows.length + " players";
  }

  // ---------- maps ----------
  function renderMaps(gs) {
    const by = new Map();
    for (const g of gs) {
      const e = by.get(g.map) || { map: g.map, games: 0, dec: 0, wins: 0, exp: [], winTimes: [] };
      e.games++;
      if (counted(g)) { e.dec++; if (won(g)) { e.wins++; e.winTimes.push(g.durationSec); } if (ok(g.pAI)) e.exp.push(g.pAI); }
      by.set(g.map, e);
    }
    const rows = [...by.values()].map((e) => {
      const exp = e.exp.length ? e.exp.reduce((a, b) => a + b, 0) / e.exp.length : null;
      return { map: e.map, games: e.games, wins: e.wins, losses: e.dec - e.wins, winp: e.dec ? e.wins / e.dec : null,
        expp: exp, diff: e.dec && ok(exp) ? e.wins / e.dec - exp : null, notcounted: e.games - e.dec, med: median(e.winTimes) };
    });
    table($("t-maps"), [
      { k: "map", t: "Map", f: (r) => `<b>${esc(r.map)}</b>` },
      { k: "games", t: "Games", num: true },
      { k: "wins", t: "Won–lost", num: true, f: (r) => `${r.wins}–${r.losses}` },
      { k: "winp", t: "Barbariq win %", num: true, f: (r) => bar(r.winp) },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "diff", t: "Vs expected", num: true, f: (r) => `<span class="${diffCls(r.diff)}">${signPct(r.diff)}</span>` },
      { k: "med", t: "Median time to win", num: true, f: (r) => mins(r.med) },
      { k: "notcounted", t: "Not counted", num: true },
    ], rows, "games");
  }

  // ---------- by setting (the bonus Barbariq was set to) ----------
  function renderSettings(gs) {
    const by = new Map();
    for (const g of gs.filter((x) => ok(x.aiBonus))) {
      const e = by.get(g.aiBonus) || [];
      e.push(g); by.set(g.aiBonus, e);
    }
    const rows = [...by.entries()].map(([b, list]) => {
      const r = record(list), rd = r.dec.filter((g) => ok(g.pAI));
      return { bonus: b, games: list.length, wins: r.w, losses: r.l, winp: r.rate,
        expp: rd.length ? rd.reduce((t, g) => t + g.pAI, 0) / rd.length : null, med: r.medWin };
    });
    table($("t-settings"), [
      { k: "bonus", t: "Set to", f: (r) => `<b>${bonusTxt(r.bonus)}</b>` },
      { k: "games", t: "Games", num: true },
      { k: "wins", t: "Won–lost", num: true, f: (r) => `${r.wins}–${r.losses}` },
      { k: "winp", t: "Win %", num: true, f: (r) => bar(r.winp) },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "med", t: "Median time to win", num: true, f: (r) => mins(r.med) },
    ], rows, "bonus", false);
  }

  // ---------- versions ----------
  function renderVersions(gs, versions, state0) {
    const rows = versions.map((v) => {
      const vg = gs.filter((g) => (g.aiVersion || "unknown") === v.version);
      const r = record(vg);
      const ratedDec = r.dec.filter((g) => ok(g.pAI));
      const peopleVg = vg.filter(vsPeople);
      return {
        version: v.version, since: v.firstSeen, games: vg.length, wins: r.w, losses: r.l, winp: r.rate,
        expp: ratedDec.length ? ratedDec.reduce((t, g) => t + g.pAI, 0) / ratedDec.length : null,
        end: RATED && peopleVg.length ? peopleVg[peopleVg.length - 1].post.mu : null,
        change: RATED && peopleVg.length ? peopleVg[peopleVg.length - 1].post.mu - peopleVg[0].pre.mu : null,
        med: r.medWin, notes: v.notes,
      };
    }).filter((r) => r.games || state0.version === "all");
    table($("t-versions"), [
      { k: "version", t: "Version", f: (r) => `<b>${esc(verName(r.version))}</b>` },
      { k: "since", t: "Released", f: (r) => (r.since ? esc(day(r.since)) : "–") },
      { k: "games", t: "Games", num: true },
      { k: "wins", t: "Won–lost", num: true, f: (r) => `${r.wins}–${r.losses}` },
      { k: "winp", t: "Win %", num: true, f: (r) => bar(r.winp) },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "end", t: "Rating at end", num: true, f: (r) => r1(r.end) },
      { k: "change", t: "Change", num: true, f: (r) => `<span class="${r.change > 0 ? "up" : r.change < 0 ? "down" : ""}">${sign(r.change)}</span>` },
      { k: "med", t: "Median time to win", num: true, f: (r) => mins(r.med) },
      { k: "notes", t: "What changed", f: (r) => `<span class="notes">${esc(r.notes) || (r.version === "unknown" ? "Versions are tracked from the replays once tools/bar-ai/update.py has imported them." : "–")}</span>` },
    ], rows, "since");
  }

  // ---------- games ----------
  function renderGames(gs, shown, name) {
    const rows = gs.slice().reverse().slice(0, shown).map((g) => ({
      date: g.date, map: g.map, g, pAI: g.pAI, result: g.result, change: ok(g.pAI) && counted(g) ? g.post.mu - g.pre.mu : null,
      version: g.aiVersion, dur: g.durationSec, bonus: g.aiBonus,
    }));
    const sides = (g) => {
      const hs = humans(g.opponents), ais = g.opponents.filter((o) => o.ai);
      const them = hs.length ? hs.length + " " + (hs.length === 1 ? "person" : "people") : ais.length + " " + ((ais[0] || {}).name || "AI");
      return `${g.aiSlots || 1} ${esc(name)}${humans(g.teammates).length ? " + " + humans(g.teammates).length : ""} v ${esc(them)}`;
    };
    table($("t-games"), [
      { k: "date", t: "When", f: (r) => esc(when(r.date)) },
      { k: "map", t: "Map", f: (r) => esc(r.map) },
      { k: "sides", t: "Sides", f: (r) => sides(r.g) },
      { k: "opp", t: "Opponents", f: (r) => `<span class="opps">${humans(r.g.opponents).map((o) => esc(o.name) + (ok(o.rating) ? ` <span class="muted">${r1(o.rating)}</span>` : "")).join(", ") || '<span class="muted">Barbarian AI test match</span>'}</span>` },
      { k: "result", t: "Result", f: (r) => `<span class="res ${r.result}">${RESULT[r.result] || r.result}</span>` },
      ...(HAS_BONUS ? [{ k: "bonus", t: "Set to", num: true, f: (r) => bonusTxt(r.bonus), h: "The bonus Barbariq was set to in the lobby" }] : []),
      { k: "pAI", t: "Predicted chance", num: true, f: (r) => pct(r.pAI), h: "Barbariq's chance to win from the ratings before the game" },
      { k: "change", t: "Rating", num: true, f: (r) => `<span class="${r.change > 0 ? "up" : r.change < 0 ? "down" : ""}">${sign(r.change)}</span>` },
      { k: "version", t: "Version", f: (r) => esc(verName(r.version)) + (r.g.versionSource === "install date" ? ' <span class="few" title="Worked out from what was installed at the time; the replay doesn\'t name the version">≈</span>' : "") },
      { k: "dur", t: "Length", num: true, f: (r) => mins(r.dur) },
    ], rows, "date");
    $("more-games").hidden = gs.length <= shown;
  }

  // ---------- what Barbariq is worth at each bonus (bonus_ratings.json from QarbarianAI) ----------
  function worth(br) {
    const sec = $("worth");
    sec.hidden = false;
    const maps = Object.entries(br.per_map || {}).sort((a, b) => b[1].matches - a[1].matches || a[0].localeCompare(b[0]));
    const sel = $("worth-map");
    sel.innerHTML = `<option value="">All maps (${br.matches} matches)</option>` +
      maps.map(([m, v]) => `<option value="${esc(m)}">${esc(m)} (${v.matches})</option>`).join("");
    const show = () => {
      const m = sel.value, d = m ? br.per_map[m] : br;
      const rows = (d.per_bonus || []).slice().sort((a, b) => a.bonus - b.bonus);
      const note = $("worth-note");
      if (m) {
        const sh = d.shift, few = d.matches < 4 || Math.abs(sh) < 1;
        note.textContent = `${d.matches} match${d.matches === 1 ? "" : "es"} on this map, ${d.won} won, average opponent ${r1(d.average_opponent)}. ` +
          `Barbariq is worth ${Math.abs(sh).toFixed(1)} ${sh >= 0 ? "more" : "less"} here than on an average map` +
          (few ? ", which means little yet with so few matches." : ".");
      } else {
        note.textContent = `Worked out from ${br.matches} matches against people, all versions of Barbariq together.`;
      }
      worthChart(rows);
      table($("t-worth"), [
        { k: "bonus", t: "Bonus", f: (r) => `<b>${r.bonus > 0 ? "+" : ""}${r.bonus}%</b>` },
        { k: "expected", t: "Rating for an even match", num: true, f: (r) => `<b>${r1(r.expected)}</b>` + (r.played ? "" : ' <span class="muted" title="Not played at this bonus yet: continues the line of the others">estimate</span>') },
        { k: "low", t: "Likely range", num: true, f: (r) => `${r1(r.low)} – ${r1(r.high)}` },
        { k: "matches", t: "Matches", num: true, f: (r) => (r.matches ? String(r.matches) : "–") },
        ...(m ? [] : [
          { k: "won", t: "Won", num: true, f: (r) => (r.matches ? `${r.won} of ${r.matches}` : "–") },
          { k: "average_opponent", t: "Average opponent", num: true, f: (r) => r1(r.average_opponent) },
        ]),
      ], rows.map((r) => ({ ...r, games: r.matches })), "bonus", false);
    };
    sel.addEventListener("change", show);
    let rz; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(show, 150); });
    show();
  }
  function worthChart(rows) {
    const svg = $("worth-chart");
    const W = svg.clientWidth || 800, H = Math.max(220, Math.min(340, W * 0.38));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.height = H + "px";
    if (!rows.length) { svg.innerHTML = ""; return; }
    const pad = { l: 44, r: 16, t: 16, b: 34 };
    const lo = Math.floor(Math.min(...rows.map((r) => r.low)) / 5) * 5, hi = Math.ceil(Math.max(...rows.map((r) => r.high)) / 5) * 5;
    const b0 = rows[0].bonus, b1 = rows[rows.length - 1].bonus;
    const x = (b) => pad.l + ((b - b0) / (b1 - b0 || 1)) * (W - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
    let out = "";
    for (let v = lo; v <= hi; v += 5) out += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    rows.forEach((r) => { out += `<text class="axis" x="${x(r.bonus)}" y="${H - 12}" text-anchor="middle">${r.bonus > 0 ? "+" : ""}${r.bonus}%</text>`; });
    out += `<polygon class="band" points="${rows.map((r) => `${x(r.bonus)},${y(r.high)}`).join(" ")} ${rows.slice().reverse().map((r) => `${x(r.bonus)},${y(r.low)}`).join(" ")}"/>`;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      out += `<line class="${a.played && b.played ? "line" : "line est"}" x1="${x(a.bonus)}" y1="${y(a.expected)}" x2="${x(b.bonus)}" y2="${y(b.expected)}"/>`;
    }
    rows.forEach((r) => {
      out += `<circle class="${r.played ? "dot" : "dot est"}" cx="${x(r.bonus)}" cy="${y(r.expected)}" r="${r.played ? 5 : 4}"><title>${r.bonus > 0 ? "+" : ""}${r.bonus}%: ${r1(r.expected)} (${r1(r.low)}–${r1(r.high)})${r.played ? `, ${r.matches} matches` : ", not played yet"}</title></circle>`;
    });
    svg.innerHTML = out;
  }
}
