/* babariq stats page. Reads data/games.json, data/versions.json and data/config.json,
   rates babariq game by game (OpenSkill, Weng-Lin Bradley-Terry, like Beyond All Reason)
   and fills the page. You shouldn't need to edit this file to update the stats. */
{
  const MU0 = 25, SIG0 = 25 / 3, BETA = 25 / 6, KAPPA = 0.0001;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (x) => (x == null || isNaN(x) ? "–" : Math.round(x * 100) + "%");
  const r1 = (x) => (x == null || isNaN(x) ? "–" : x.toFixed(1));
  const sign = (x) => (x == null || isNaN(x) ? "–" : (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(x).toFixed(1));
  const signPct = (x) => (x == null || isNaN(x) ? "–" : (x > 0 ? "+" : x < 0 ? "−" : "±") + Math.abs(Math.round(x * 100)) + " pts");
  const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const when = (iso) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const mins = (s) => (s ? Math.round(s / 60) + " min" : "–");
  const rated = (p) => ({ mu: p.rating ?? MU0, s2: (p.uncertainty ?? SIG0) ** 2 });

  // Probability side A beats side B (Bradley-Terry with OpenSkill's c).
  function winProb(a, b) {
    const c = Math.sqrt(a.s2 + b.s2 + 2 * BETA * BETA);
    return { p: 1 / (1 + Math.exp((b.mu - a.mu) / c)), c };
  }
  function side(list) {
    return list.reduce((t, p) => ({ mu: t.mu + p.mu, s2: t.s2 + p.s2 }), { mu: 0, s2: 0 });
  }

  // ---------- rate every game in order ----------
  function rate(games) {
    let ai = { mu: MU0, s2: SIG0 * SIG0 };
    for (const g of games) {
      const n = g.aiSlots || 1;
      const aiSide = side([...Array(n)].map(() => ai).concat((g.teammates || []).map(rated)));
      const humanSide = side((g.opponents || []).map(rated));
      const { p, c } = winProb(aiSide, humanSide);
      g.pre = { mu: ai.mu, sig: Math.sqrt(ai.s2) };
      g.pAI = p;
      if (g.result === "win" || g.result === "loss") {
        const s = g.result === "win" ? 1 : 0;
        const omega = (aiSide.s2 / c) * (s - p);
        const delta = (Math.sqrt(aiSide.s2) / c) * (aiSide.s2 / (c * c)) * p * (1 - p);
        const share = (n * ai.s2) / aiSide.s2;
        ai = { mu: ai.mu + share * omega, s2: ai.s2 * Math.max(1 - share * delta, KAPPA) };
      }
      g.post = { mu: ai.mu, sig: Math.sqrt(ai.s2) };
    }
    return ai;
  }

  // Rating r for one player that makes their expected wins match their real wins.
  function expectedRating(entries) {
    const wins = entries.reduce((t, e) => t + e.won, 0);
    const target = (wins + 0.5) / (entries.length + 1) * entries.length; // smoothed, never all-or-nothing
    const expWins = (r) => entries.reduce((t, e) => {
      const mine = { mu: r, s2: e.me.s2 };
      const hs = side(e.mates.concat([mine]));
      return t + winProb(hs, e.aiSide).p;
    }, 0);
    let lo = -20, hi = 80;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (expWins(mid) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  // ---------- load ----------
  const load = (f) => fetch("data/" + f, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  Promise.all([load("games.json"), load("versions.json"), load("config.json").catch(() => ({}))])
    .then(([gd, vd, cfg]) => start(gd, vd, cfg))
    .catch((e) => {
      $("kpis").innerHTML = '<p class="load-error">The stats couldn\'t be loaded (' + esc(e.message) + "). Open this page through the web server, not as a file.</p>";
    });

  function start(gd, vd, cfg) {
    const games = (gd.games || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const versions = (vd.versions || []).slice().sort((a, b) => a.firstSeen.localeCompare(b.firstSeen));
    const name = cfg.displayName || "babariq";
    const current = rate(games);
    document.querySelectorAll("#ai-name").forEach((n) => (n.textContent = name));
    if (cfg.description) $("ai-desc").textContent = cfg.description;
    if (gd.updated) $("updated").textContent = "Updated " + when(gd.updated);
    $("sample-note").hidden = !gd.sample;
    const minGames = cfg.minGamesForPlayerTable || 1;

    // Version filter options: newest first.
    const vsel = $("f-version");
    vsel.innerHTML = '<option value="all">All versions</option>' +
      versions.slice().reverse().map((v) => `<option value="${esc(v.version)}">v${esc(v.version)}</option>`).join("");

    let shown = 25;
    const state = { version: "all", period: "all", format: "all" };
    const filtered = () => {
      const now = games.length ? new Date(games[games.length - 1].date).getTime() : Date.now();
      const since = state.period === "all" ? -Infinity : Math.max(now, Date.now()) - state.period * 864e5;
      return games.filter((g) =>
        (state.version === "all" || g.aiVersion === state.version) &&
        new Date(g.date).getTime() >= since &&
        (state.format === "all" || (state.format === "1" ? g.opponents.length === 1 && (g.aiSlots || 1) === 1 : g.opponents.length > 1 || (g.aiSlots || 1) > 1)));
    };

    function render() {
      const gs = filtered();
      const decided = gs.filter((g) => g.result === "win" || g.result === "loss");
      $("filter-count").textContent = gs.length + " game" + (gs.length === 1 ? "" : "s");
      renderKpis(gs, decided, current, versions);
      renderChart(games, versions, gs);
      renderPlayers(decided, current, minGames);
      renderMaps(decided);
      renderVersions(games, versions);
      renderGames(gs, shown);
    }
    ["f-version", "f-period", "f-format"].forEach((id) => $(id).addEventListener("change", (e) => {
      state[id.slice(2)] = e.target.value; shown = 25; render();
    }));
    $("player-search").addEventListener("input", () => filterPlayers());
    $("more-games").addEventListener("click", () => { shown += 25; renderGames(filtered(), shown); });
    window.addEventListener("resize", () => renderChart(games, versions, filtered()));
    render();
  }

  // ---------- key figures ----------
  function renderKpis(gs, decided, current, versions) {
    const wins = decided.filter((g) => g.result === "win").length;
    const exp = decided.reduce((t, g) => t + g.pAI, 0);
    const last = gs[gs.length - 1];
    const first = gs[0];
    const change = last && first ? last.post.mu - first.pre.mu : null;
    const latestV = versions.length ? versions[versions.length - 1].version : (last && last.aiVersion);
    const players = new Set(gs.flatMap((g) => g.opponents.filter((o) => !o.ai).map((o) => o.name)));
    const tiles = [
      ["Current rating", r1(current.mu), "± " + r1(Math.sqrt(current.s2)) + " uncertainty", "big"],
      ["Rating change", sign(change), "over the games shown"],
      ["Win %", pct(decided.length ? wins / decided.length : null), wins + " won · " + (decided.length - wins) + " lost"],
      ["Expected win %", pct(decided.length ? exp / decided.length : null), "from ratings before each game"],
      ["Games", String(gs.length), players.size + " different human" + (players.size === 1 ? "" : "s")],
      ["Current version", latestV ? "v" + latestV : "–", versions.length + " version" + (versions.length === 1 ? "" : "s") + " so far"],
    ];
    $("kpis").innerHTML = tiles.map(([k, v, s, cls]) =>
      `<div class="kpi ${cls || ""}"><p class="k">${esc(k)}</p><p class="v">${esc(v)}</p><p class="s">${esc(s)}</p></div>`).join("");
  }

  // ---------- rating chart ----------
  function renderChart(all, versions, gs) {
    const svg = $("chart"), tip = $("chart-tip");
    const W = svg.clientWidth || 800, H = Math.max(240, Math.min(380, W * 0.42));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.height = H + "px";
    if (!all.length) { svg.innerHTML = ""; return; }
    const pad = { l: 40, r: 14, t: 18, b: 28 };
    const pts = [{ i: 0, mu: all[0].pre.mu, sig: all[0].pre.sig, g: null }].concat(all.map((g, i) => ({ i: i + 1, mu: g.post.mu, sig: g.post.sig, g })));
    const lo = Math.floor(Math.min(...pts.map((p) => p.mu - p.sig)) / 5) * 5;
    const hi = Math.ceil(Math.max(...pts.map((p) => p.mu + p.sig)) / 5) * 5;
    const x = (i) => pad.l + (i / (pts.length - 1 || 1)) * (W - pad.l - pad.r);
    const y = (v) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
    const inSel = new Set(gs);
    let out = "";
    for (let v = lo; v <= hi; v += 5) {
      out += `<line class="grid" x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    // highlight the filtered games
    if (gs.length && gs.length < all.length) {
      const idx = all.map((g, i) => (inSel.has(g) ? i + 1 : -1)).filter((i) => i > 0);
      out += `<rect class="sel" x="${x(idx[0] - 1)}" y="${pad.t}" width="${Math.max(2, x(idx[idx.length - 1]) - x(idx[0] - 1))}" height="${H - pad.t - pad.b}"/>`;
    }
    // version lines
    versions.forEach((v) => {
      const i = all.findIndex((g) => g.aiVersion === v.version);
      if (i < 0) return;
      const vx = x(i + (i ? 0.5 : 0));
      out += `<line class="vline" x1="${vx}" x2="${vx}" y1="${pad.t}" y2="${H - pad.b}"/><text class="vlabel" x="${vx + 4}" y="${pad.t + 10}">v${esc(v.version)}</text>`;
    });
    const band = pts.map((p) => `${x(p.i)},${y(p.mu + p.sig)}`).join(" ") + " " + pts.slice().reverse().map((p) => `${x(p.i)},${y(p.mu - p.sig)}`).join(" ");
    out += `<polygon class="band" points="${band}"/>`;
    out += `<polyline class="line" points="${pts.map((p) => `${x(p.i)},${y(p.mu)}`).join(" ")}"/>`;
    out += `<text class="axis" x="${pad.l}" y="${H - 8}">Game 1</text><text class="axis" x="${W - pad.r}" y="${H - 8}" text-anchor="end">Game ${all.length}</text>`;
    out += `<circle class="dot" id="chart-dot" r="5" cx="-10" cy="-10"/>`;
    svg.innerHTML = out;
    const dot = svg.querySelector("#chart-dot");
    svg.onpointermove = (e) => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * W;
      const i = Math.max(1, Math.min(pts.length - 1, Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (pts.length - 1))));
      const p = pts[i], g = p.g;
      dot.setAttribute("cx", x(p.i)); dot.setAttribute("cy", y(p.mu));
      tip.hidden = false;
      tip.innerHTML = `<b>Game ${p.i}</b> · ${esc(day(g.date))}<br>${esc(g.map)}<br>vs ${esc(g.opponents.map((o) => o.name).join(", "))}<br>` +
        `<span class="${g.result}">${g.result === "win" ? "Won" : g.result === "loss" ? "Lost" : "No result"}</span> · rating ${r1(p.mu)} (${sign(g.post.mu - g.pre.mu)})`;
      const tx = (x(p.i) / W) * rect.width;
      tip.style.left = Math.min(rect.width - 230, Math.max(0, tx - 110)) + "px";
      tip.style.top = Math.max(0, (y(p.mu) / H) * rect.height - 110) + "px";
    };
    svg.onpointerleave = () => { tip.hidden = true; dot.setAttribute("cx", -10); };
  }

  // ---------- table helper (sortable) ----------
  function table(el, cols, rows, sortKey, desc = true) {
    let key = sortKey, down = desc;
    function draw() {
      const sorted = rows.slice().sort((a, b) => {
        const va = a[key], vb = b[key];
        const c = typeof va === "string" ? va.localeCompare(vb) : (va ?? -1e9) - (vb ?? -1e9);
        return down ? -c : c;
      });
      el.innerHTML = "<thead><tr>" + cols.map((c) =>
        `<th scope="col" class="${c.num ? "num" : ""}"><button type="button" data-k="${c.k}" aria-sort="${c.k === key ? (down ? "descending" : "ascending") : "none"}">${esc(c.t)}${c.k === key ? (down ? " ↓" : " ↑") : ""}</button></th>`).join("") +
        "</tr></thead><tbody>" + (sorted.length ? sorted.map((r) => "<tr" + (r._attr || "") + ">" + cols.map((c) =>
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
  const bar = (v, cls = "") => (v == null ? "–" : `<span class="pbar ${cls}"><span style="width:${Math.round(v * 100)}%"></span></span>${pct(v)}`);
  const diffCls = (d) => (d == null ? "" : d > 0.05 ? "up" : d < -0.05 ? "down" : "");

  // ---------- players ----------
  let playerRows = [];
  function renderPlayers(decided, current, minGames) {
    const by = new Map();
    for (const g of decided) {
      const aiSide = side([...Array(g.aiSlots || 1)].map(() => ({ mu: g.pre.mu, s2: g.pre.sig ** 2 })).concat((g.teammates || []).map(rated)));
      const humans = g.opponents.filter((o) => !o.ai);
      for (const o of humans) {
        const e = by.get(o.name) || { name: o.name, entries: [], last: null };
        e.entries.push({
          won: g.result === "loss" ? 1 : 0,
          p: 1 - g.pAI,
          me: rated(o),
          mates: g.opponents.filter((m) => m !== o).map(rated),
          aiSide,
          solo: humans.length === 1,
        });
        e.last = o; e.lastDate = g.date;
        by.set(o.name, e);
      }
    }
    playerRows = [...by.values()].filter((e) => e.entries.length >= minGames).map((e) => {
      const n = e.entries.length, w = e.entries.reduce((t, x) => t + x.won, 0);
      const expP = e.entries.reduce((t, x) => t + x.p, 0) / n;
      const cur = e.last.rating;
      const vsNow = 1 - winProb({ mu: current.mu, s2: current.s2 }, rated(e.last)).p;
      const expR = expectedRating(e.entries);
      return {
        name: e.name, games: n, wins: w, losses: n - w, winp: w / n, expp: expP, diff: w / n - expP,
        rating: cur, expr: expR, gap: cur == null ? null : expR - cur, nextp: vsNow, lastDate: e.lastDate,
      };
    });
    filterPlayers();
  }
  function filterPlayers() {
    const q = $("player-search").value.trim().toLowerCase();
    const rows = playerRows.filter((r) => !q || r.name.toLowerCase().includes(q));
    table($("t-players"), [
      { k: "name", t: "Player", f: (r) => `<b>${esc(r.name)}</b>` },
      { k: "games", t: "Games", num: true },
      { k: "wins", t: "Won", num: true, f: (r) => `${r.wins}–${r.losses}` },
      { k: "winp", t: "Win %", num: true, f: (r) => bar(r.winp, "h") },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "diff", t: "Vs expected", num: true, f: (r) => `<span class="${diffCls(r.diff)}">${signPct(r.diff)}</span>` },
      { k: "rating", t: "Current rating", num: true, f: (r) => r1(r.rating) },
      { k: "expr", t: "Expected rating", num: true, f: (r) => r1(r.expr) + (r.games < 3 ? '<span class="few" title="Fewer than 3 games">*</span>' : "") },
      { k: "nextp", t: "Chance to win next 1v1", num: true, f: (r) => pct(r.nextp) },
    ], rows, "winp");
  }

  // ---------- maps ----------
  function renderMaps(decided) {
    const by = new Map();
    for (const g of decided) {
      const e = by.get(g.map) || { map: g.map, games: 0, wins: 0, exp: 0, opp: 0, dur: 0 };
      e.games++; e.wins += g.result === "win"; e.exp += g.pAI; e.dur += g.durationSec || 0;
      e.opp += g.opponents.filter((o) => !o.ai).reduce((t, o) => t + (o.rating ?? MU0), 0) / Math.max(1, g.opponents.filter((o) => !o.ai).length);
      by.set(g.map, e);
    }
    const rows = [...by.values()].map((e) => ({
      map: e.map, games: e.games, wins: e.wins, winp: e.wins / e.games, expp: e.exp / e.games,
      diff: e.wins / e.games - e.exp / e.games, opp: e.opp / e.games, dur: e.dur / e.games,
    }));
    table($("t-maps"), [
      { k: "map", t: "Map", f: (r) => `<b>${esc(r.map)}</b>` },
      { k: "games", t: "Games", num: true },
      { k: "wins", t: "Won", num: true, f: (r) => `${r.wins}–${r.games - r.wins}` },
      { k: "winp", t: "babariq win %", num: true, f: (r) => bar(r.winp) },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "diff", t: "Vs expected", num: true, f: (r) => `<span class="${diffCls(r.diff)}">${signPct(r.diff)}</span>` },
      { k: "opp", t: "Avg opponent rating", num: true, f: (r) => r1(r.opp) },
      { k: "dur", t: "Avg length", num: true, f: (r) => mins(r.dur) },
    ], rows, "games");
  }

  // ---------- versions ----------
  function renderVersions(all, versions) {
    const rows = versions.map((v) => {
      const gs = all.filter((g) => g.aiVersion === v.version);
      const dec = gs.filter((g) => g.result === "win" || g.result === "loss");
      const w = dec.filter((g) => g.result === "win").length;
      return {
        version: v.version, since: v.firstSeen, games: gs.length, wins: w, losses: dec.length - w,
        winp: dec.length ? w / dec.length : null, expp: dec.length ? dec.reduce((t, g) => t + g.pAI, 0) / dec.length : null,
        start: gs.length ? gs[0].pre.mu : null, end: gs.length ? gs[gs.length - 1].post.mu : null,
        change: gs.length ? gs[gs.length - 1].post.mu - gs[0].pre.mu : null, notes: v.notes || "",
      };
    });
    table($("t-versions"), [
      { k: "version", t: "Version", f: (r) => `<b>v${esc(r.version)}</b>` },
      { k: "since", t: "First played", f: (r) => esc(day(r.since)) },
      { k: "games", t: "Games", num: true },
      { k: "winp", t: "Win %", num: true, f: (r) => bar(r.winp) },
      { k: "expp", t: "Expected win %", num: true, f: (r) => pct(r.expp) },
      { k: "end", t: "Rating at end", num: true, f: (r) => r1(r.end) },
      { k: "change", t: "Change", num: true, f: (r) => `<span class="${r.change > 0 ? "up" : r.change < 0 ? "down" : ""}">${sign(r.change)}</span>` },
      { k: "notes", t: "What changed", f: (r) => `<span class="notes">${esc(r.notes) || "–"}</span>` },
    ], rows, "since");
  }

  // ---------- games ----------
  function renderGames(gs, shown) {
    const rows = gs.slice().reverse().slice(0, shown).map((g) => ({
      date: g.date, map: g.map, g, pAI: g.pAI, result: g.result, change: g.post.mu - g.pre.mu, version: g.aiVersion, dur: g.durationSec,
    }));
    table($("t-games"), [
      { k: "date", t: "When", f: (r) => esc(when(r.date)) },
      { k: "map", t: "Map", f: (r) => esc(r.map) },
      { k: "opp", t: "Opponents", f: (r) => r.g.opponents.map((o) => `${esc(o.name)}${o.rating != null ? ` <span class="muted">${r1(o.rating)}</span>` : ""}`).join(", ") +
          ((r.g.aiSlots || 1) > 1 ? ` <span class="muted">(vs ${r.g.aiSlots}× babariq)</span>` : "") },
      { k: "pAI", t: "babariq chance", num: true, f: (r) => pct(r.pAI) },
      { k: "result", t: "Result", f: (r) => `<span class="res ${r.result}">${r.result === "win" ? "Won" : r.result === "loss" ? "Lost" : "No result"}</span>` },
      { k: "change", t: "Rating", num: true, f: (r) => `<span class="${r.change > 0 ? "up" : r.change < 0 ? "down" : ""}">${sign(r.change)}</span>` },
      { k: "version", t: "Version", f: (r) => "v" + esc(r.version) },
      { k: "dur", t: "Length", num: true, f: (r) => mins(r.dur) },
    ], rows, "date");
    $("more-games").hidden = gs.length <= shown;
  }
}
