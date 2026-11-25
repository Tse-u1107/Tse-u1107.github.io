(function () {
  const Y0 = 1995;
  const Y1 = 2025;
  const AY = [1995, 2005, 2015, 2025];

  // k key, n name, s short, ind BLS industry, c color,
  // a = share anchors (%) at AY, e=[employment M, growth/yr],
  // w=[hourly $, growth/yr], h weekly hours, x recession sensitivity
  const S = [
    {
      k: "IT",
      n: "Information Technology",
      s: "Info Tech",
      ind: "Information",
      c: "#2f6fdb",
      a: [10, 14, 19, 33],
      e: [2.7, 0.002],
      w: [18, 0.036],
      h: 36,
      x: 1,
    },
    {
      k: "HC",
      n: "Health Care",
      s: "Health Care",
      ind: "Health care",
      c: "#d0457a",
      a: [11, 13, 14, 10],
      e: [11, 0.027],
      w: [14.5, 0.028],
      h: 33,
      x: 0.3,
    },
    {
      k: "FN",
      n: "Financials",
      s: "Financials",
      ind: "Financial activities",
      c: "#2a9d8f",
      a: [12, 20, 15, 14],
      e: [6.8, 0.004],
      w: [14, 0.034],
      h: 36,
      x: 1,
    },
    {
      k: "CM",
      n: "Communication Services",
      s: "Comm. Svcs",
      ind: "Telecom and media",
      c: "#8e5bd6",
      a: [11, 9, 10, 10],
      e: [1.3, -0.012],
      w: [17, 0.029],
      h: 36,
      x: 1,
    },
    {
      k: "CD",
      n: "Consumer Discretionary",
      s: "Cons. Disc.",
      ind: "Retail and leisure",
      c: "#e07b1f",
      a: [11, 10, 11, 11],
      e: [17, 0.006],
      w: [9, 0.03],
      h: 30,
      x: 1.3,
    },
    {
      k: "IN",
      n: "Industrials",
      s: "Industrials",
      ind: "Manufacturing",
      c: "#5f7087",
      a: [11, 10, 9, 8],
      e: [17, -0.012],
      w: [15, 0.03],
      h: 41,
      x: 1.6,
    },
    {
      k: "CS",
      n: "Consumer Staples",
      s: "Cons. Staples",
      ind: "Food and grocery",
      c: "#4e9f3d",
      a: [12, 9, 8, 6],
      e: [3.2, 0.004],
      w: [11, 0.03],
      h: 34,
      x: 0.5,
    },
    {
      k: "EN",
      n: "Energy",
      s: "Energy",
      ind: "Mining and logging",
      c: "#9a6b3a",
      a: [8, 9, 6, 3],
      e: [0.6, 0.005],
      w: [18, 0.031],
      h: 44,
      x: 2,
    },
    {
      k: "UT",
      n: "Utilities",
      s: "Utilities",
      ind: "Utilities",
      c: "#b8860b",
      a: [7, 3, 3, 2],
      e: [0.6, -0.005],
      w: [24, 0.031],
      h: 42,
      x: 0.3,
    },
    {
      k: "RE",
      n: "Real Estate",
      s: "Real Estate",
      ind: "Real estate",
      c: "#17a2b8",
      a: [1, 1, 2, 2],
      e: [1.4, 0.008],
      w: [14, 0.031],
      h: 35,
      x: 1.2,
    },
    {
      k: "MT",
      n: "Materials",
      s: "Materials",
      ind: "Chemicals and materials",
      c: "#a34c4c",
      a: [6, 2, 3, 1],
      e: [1, -0.008],
      w: [17, 0.03],
      h: 42,
      x: 1.5,
    },
  ];

  const SK = Object.fromEntries(S.map((s) => [s.k, s]));

  const EV = [
    {
      id: "netscape",
      n: "Netscape IPO",
      y0: 1995,
      y1: 1995,
      d: "August 1995",
      cat: "Technology",
      sec: ["IT", "CM"],
      txt: "The browser company’s public offering marks the start of the commercial web.",
      src: "SEC EDGAR filings (placeholder)",
    },
    {
      id: "wto",
      n: "China joins WTO",
      y0: 2001,
      y1: 2001,
      d: "December 2001",
      cat: "Policy",
      sec: ["IN", "MT"],
      txt: "Trade liberalization reshapes global manufacturing supply chains.",
      src: "WTO accession record (placeholder)",
    },
    {
      id: "dotcom",
      n: "Dot-com bust",
      y0: 2000,
      y1: 2002,
      d: "2000–2002",
      cat: "Economy",
      sec: ["IT", "CM"],
      txt: "Technology valuations fall sharply; the NBER dates a recession in 2001.",
      src: "NBER Business Cycle Dating Committee",
    },
    {
      id: "sox",
      n: "Sarbanes–Oxley",
      y0: 2002,
      y1: 2002,
      d: "July 2002",
      cat: "Policy",
      sec: ["FN"],
      txt: "New corporate governance and reporting rules for public companies.",
      src: "Public Law 107-204 (placeholder)",
    },
    {
      id: "aws",
      n: "Cloud launches",
      y0: 2006,
      y1: 2006,
      d: "March 2006",
      cat: "Technology",
      sec: ["IT"],
      txt: "On-demand cloud computing becomes a commercial product.",
      src: "Company announcement (placeholder)",
    },
    {
      id: "iphone",
      n: "iPhone release",
      y0: 2007,
      y1: 2007,
      d: "June 2007",
      cat: "Technology",
      sec: ["IT", "CM", "CD"],
      txt: "Smartphones become a mass-market computing platform.",
      src: "Company announcement (placeholder)",
    },
    {
      id: "gfc",
      n: "Financial crisis",
      y0: 2008,
      y1: 2009,
      d: "Dec 2007 – Jun 2009",
      cat: "Economy",
      sec: ["FN", "RE", "IN"],
      txt: "A severe recession centered on housing and credit markets.",
      src: "NBER Business Cycle Dating Committee",
    },
    {
      id: "dodd",
      n: "Dodd–Frank",
      y0: 2010,
      y1: 2010,
      d: "July 2010",
      cat: "Policy",
      sec: ["FN"],
      txt: "Broad financial regulation reform after the crisis.",
      src: "Public Law 111-203 (placeholder)",
    },
    {
      id: "covid",
      n: "COVID-19 recession",
      y0: 2020,
      y1: 2020,
      d: "Feb – Apr 2020",
      cat: "Economy",
      sec: ["CD", "EN", "IN"],
      txt: "A short, deep recession with a sudden shift to remote work.",
      src: "NBER Business Cycle Dating Committee",
    },
    {
      id: "gpt",
      n: "ChatGPT release",
      y0: 2022,
      y1: 2022,
      d: "November 2022",
      cat: "Technology",
      sec: ["IT", "CM"],
      txt: "Generative AI reaches a mass audience.",
      src: "Company announcement (placeholder)",
    },
    {
      id: "lay",
      n: "Tech layoffs",
      y0: 2022,
      y1: 2023,
      d: "2022–2023",
      cat: "Layoffs",
      sec: ["IT", "CM"],
      txt: "Large workforce reductions across major technology firms.",
      src: "Company filings (placeholder)",
    },
  ];

  const CATS = ["Technology", "Economy", "Policy", "Layoffs"];
  const CC = {
    Technology: "#2f6fdb",
    Economy: "#c2410c",
    Policy: "#7c3aed",
    Layoffs: "#be123c",
  };
  const IND = {
    emp: "Employment",
    hr: "Hourly earnings",
    wk: "Weekly earnings",
  };
  const UNIT = {
    emp: "millions of jobs",
    hr: "$ per hour",
    wk: "$ per week",
  };

  // ---- mock data generators ----
  const lerp = (a, y) => {
    for (let i = 0; i < 3; i++) {
      if (y <= AY[i + 1]) {
        const t = (y - AY[i]) / (AY[i + 1] - AY[i]);
        return a[i] + (a[i + 1] - a[i]) * t;
      }
    }
    return a[3];
  };

  const tot = (y) => 5 * Math.pow(10, (y - Y0) / 30);

  function share(y) {
    const r = S.map((s) => lerp(s.a, y));
    const t = d3.sum(r);
    return Object.fromEntries(S.map((s, i) => [s.k, (r[i] / t) * 100]));
  }

  const DIP = {
    2001: 0.99,
    2002: 0.98,
    2003: 0.985,
    2009: 0.96,
    2010: 0.955,
    2011: 0.975,
    2020: 0.92,
    2021: 0.97,
  };

  const nz = (i, y) => Math.sin(i * 12.9898 + y * 78.233);
  const YRS = d3.range(Y0, Y1 + 1);

  const LAB = Object.fromEntries(
    S.map((s, i) => [
      s.k,
      YRS.map((y) => {
        const d = DIP[y] || 1;
        const g = y - Y0;
        const emp =
          s.e[0] *
          Math.pow(1 + s.e[1], g) *
          (1 + (d - 1) * s.x) *
          (1 + 0.004 * nz(i, y));
        const hr =
          s.w[0] * Math.pow(1 + s.w[1], g) * (1 + 0.003 * nz(i + 3, y));
        return {
          y,
          emp,
          hr,
          wk: hr * s.h * (1 + (d - 1) * 0.5 * s.x),
        };
      }),
    ])
  );

  const SH = Object.fromEntries(YRS.map((y) => [y, share(y)]));

  // ---- state ----
  const dflt = () => ({
    year: 2025,
    sector: null,
    ind: "emp",
    mode: "abs",
    event: null,
    cats: new Set(CATS),
  });

  let st = dflt();
  const $ = (id) => document.getElementById(id);

  const active = () =>
    st.sector
      ? [st.sector]
      : st.event
        ? EV.find((e) => e.id === st.event).sec
        : null;

  const fmt = (v, ind, mode) =>
    mode === "pct"
      ? (v >= 0 ? "+" : "") + (v * 100).toFixed(0) + "%"
      : ind === "emp"
        ? v.toFixed(2) + "M"
        : ind === "hr"
          ? "$" + v.toFixed(2)
          : "$" + Math.round(v);

  const tp = $("tip");

  const showTip = (e, h) => {
    tp.innerHTML = h;
    tp.style.display = "block";
    const r = tp.getBoundingClientRect();
    let x = e.clientX + 14;
    let y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tp.style.left = x + "px";
    tp.style.top = y + "px";
  };

  const hideTip = () => {
    tp.style.display = "none";
  };

  function pickSector(k) {
    st.sector = st.sector === k ? null : k;
    render();
  }

  // ---- controls ----
  function seg(el, opts, get, set) {
    const d = $(el);
    d.innerHTML = "";
    Object.entries(opts).forEach(([k, l]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = l;
      b.className = get() === k ? "on" : "";
      b.onclick = () => {
        set(k);
        render();
      };
      d.appendChild(b);
    });
  }

  function controls() {
    $("yr").value = st.year;
    $("yrv").textContent = st.year;
    seg("indSeg", IND, () => st.ind, (k) => (st.ind = k));
    seg(
      "modeSeg",
      { abs: "Actual", pct: "Change since 1995" },
      () => st.mode,
      (k) => (st.mode = k)
    );

    $("catChips").innerHTML = "";
    CATS.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip" + (st.cats.has(c) ? "" : " off");
      b.innerHTML = `<i style="background:${CC[c]}"></i>${c}`;
      b.onclick = () => {
        if (st.cats.has(c)) st.cats.delete(c);
        else st.cats.add(c);
        render();
      };
      $("catChips").appendChild(b);
    });

    const sc = $("secChips");
    sc.innerHTML = "";
    const act = active();
    S.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className =
        "chip" +
        (st.sector === s.k ? " on" : "") +
        (act && !act.includes(s.k) ? " off" : "");
      b.innerHTML = `<i style="background:${s.c}"></i>${s.s}`;
      b.onclick = () => pickSector(s.k);
      sc.appendChild(b);
    });
  }

  // ---- view 1: treemap ----
  function drawTree() {
    const y = st.year;
    const sh = SH[y];
    const T = tot(y);
    const W = 560;
    const H = 400;
    const act = active();

    $("treeNote").textContent = `${y} · total ≈ $${T.toFixed(1)}T (invented)`;

    const root = d3
      .hierarchy({ children: S.map((s) => ({ s, v: sh[s.k] })) })
      .sum((d) => d.v || 0)
      .sort((a, b) => b.value - a.value);

    d3.treemap().size([W, H]).paddingInner(2).round(true)(root);

    const svg = d3.select("#tree").attr("viewBox", `0 0 ${W} ${H}`);
    svg.selectAll("*").remove();

    const g = svg
      .selectAll("g")
      .data(root.leaves())
      .join("g")
      .attr("transform", (d) => `translate(${d.x0},${d.y0})`)
      .style("cursor", "pointer")
      .on("click", (e, d) => pickSector(d.data.s.k))
      .on("mouseleave", hideTip)
      .on("mousemove", (e, d) => {
        const s = d.data.s;
        const p = sh[s.k];
        const p0 = SH[Y0][s.k];
        showTip(
          e,
          `<b>${s.n}</b><br>$${(p * T / 100).toFixed(2)}T · ${p.toFixed(1)}% of index<br>${
            p - p0 >= 0 ? "+" : ""
          }${(p - p0).toFixed(1)} pts since ${Y0}`
        );
      });

    g.append("rect")
      .attr("width", (d) => d.x1 - d.x0)
      .attr("height", (d) => d.y1 - d.y0)
      .attr("rx", 2)
      .attr("fill", (d) => d.data.s.c)
      .attr("opacity", (d) => (!act || act.includes(d.data.s.k) ? 1 : 0.22))
      .attr("stroke", (d) => (st.sector === d.data.s.k ? "var(--ink)" : "none"))
      .attr("stroke-width", 3);

    g.filter((d) => d.x1 - d.x0 > 62 && d.y1 - d.y0 > 36).each(function (d) {
      const t = d3.select(this);
      const big = d.x1 - d.x0 > 150 && d.y1 - d.y0 > 90;
      t.append("text")
        .attr("x", 8)
        .attr("y", big ? 26 : 18)
        .attr("fill", "#fff")
        .attr("font-size", big ? 17 : 12)
        .attr("font-weight", 600)
        .attr("opacity", !act || act.includes(d.data.s.k) ? 1 : 0.5)
        .text(d.data.s.s);
      t.append("text")
        .attr("x", 8)
        .attr("y", big ? 48 : 34)
        .attr("fill", "#fff")
        .attr("font-size", big ? 22 : 12)
        .attr("font-weight", big ? 700 : 400)
        .attr("opacity", !act || act.includes(d.data.s.k) ? 1 : 0.5)
        .text(sh[d.data.s.k].toFixed(1) + "%");
    });
  }

  // ---- view 2: labor lines ----
  function drawLab() {
    const W = 640;
    const H = 400;
    const m = { l: 54, r: 14, t: 10, b: 28 };
    const ind = st.ind;
    const mode = st.mode;
    const act = active();

    $("labTitle").textContent =
      IND[st.ind] + (mode === "pct" ? ", change since 1995" : "");
    $("labNote").textContent =
      UNIT[ind] + (mode === "abs" && ind === "emp" ? " · log scale" : "");

    const series = S.map((s) => ({
      s,
      pts: LAB[s.k].map((p) => ({
        y: p.y,
        v: mode === "abs" ? p[ind] : p[ind] / LAB[s.k][0][ind] - 1,
      })),
    }));

    const all = series.flatMap((d) => d.pts.map((p) => p.v));
    const x = d3.scaleLinear([Y0, Y1], [m.l, W - m.r]);
    const y =
      mode === "abs"
        ? d3.scaleLog([d3.min(all) * 0.9, d3.max(all) * 1.1], [H - m.b, m.t])
        : d3
            .scaleLinear([Math.min(0, d3.min(all)), d3.max(all)], [H - m.b, m.t])
            .nice();

    const svg = d3.select("#lab").attr("viewBox", `0 0 ${W} ${H}`);
    svg.selectAll("*").remove();

    const yt = mode === "abs" ? y.ticks(5) : y.ticks(6);
    svg
      .append("g")
      .attr("class", "grid")
      .selectAll("line")
      .data(yt)
      .join("line")
      .attr("x1", m.l)
      .attr("x2", W - m.r)
      .attr("y1", y)
      .attr("y2", y);

    const ev = st.event && EV.find((e) => e.id === st.event);
    if (ev) {
      svg
        .append("rect")
        .attr("x", x(ev.y0 - 0.5))
        .attr("width", x(ev.y1 + 0.5) - x(ev.y0 - 0.5))
        .attr("y", m.t)
        .attr("height", H - m.t - m.b)
        .attr("fill", "var(--hl)");
    }

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).ticks(7).tickFormat(d3.format("d")));

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(${m.l},0)`)
      .call(
        d3
          .axisLeft(y)
          .tickValues(yt)
          .tickFormat((v) =>
            mode === "pct"
              ? (v > 0 ? "+" : "") + Math.round(v * 100) + "%"
              : ind === "emp"
                ? d3.format("~g")(v)
                : "$" + d3.format("~g")(v)
          )
      )
      .call((a) => a.select(".domain").remove());

    const ln = d3
      .line()
      .x((p) => x(p.y))
      .y((p) => y(p.v));

    series.forEach((d) => {
      const on = !act || act.includes(d.s.k);
      svg
        .append("path")
        .attr("d", ln(d.pts))
        .attr("fill", "none")
        .attr("stroke", d.s.c)
        .attr("stroke-width", on && act ? 3 : 1.8)
        .attr("opacity", on ? (act ? 1 : 0.85) : 0.14);
    });

    if (act) {
      act.forEach((k) => {
        const d = series.find((q) => q.s.k === k);
        const p = d.pts[d.pts.length - 1];
        svg
          .append("text")
          .attr("x", W - m.r - 4)
          .attr("y", y(p.v) - 7)
          .attr("text-anchor", "end")
          .attr("font-size", 11)
          .attr("font-weight", 600)
          .attr("fill", d.s.c)
          .text(d.s.s);
      });
    }

    svg
      .append("line")
      .attr("x1", x(st.year))
      .attr("x2", x(st.year))
      .attr("y1", m.t)
      .attr("y2", H - m.b)
      .attr("stroke", "var(--ink)")
      .attr("stroke-dasharray", "4 3");

    const cur = svg
      .append("line")
      .attr("y1", m.t)
      .attr("y2", H - m.b)
      .attr("stroke", "var(--mut)")
      .attr("opacity", 0);

    svg
      .append("rect")
      .attr("x", m.l)
      .attr("y", m.t)
      .attr("width", W - m.l - m.r)
      .attr("height", H - m.t - m.b)
      .attr("fill", "transparent")
      .on("mousemove", (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const yr = Math.max(
          Y0,
          Math.min(
            Y1,
            Math.round(
              x.invert(
                m.l + ((e.clientX - r.left) / r.width) * (W - m.l - m.r)
              )
            )
          )
        );
        cur.attr("x1", x(yr)).attr("x2", x(yr)).attr("opacity", 0.6);
        const rows = series
          .filter((d) => !act || act.includes(d.s.k))
          .map((d) => ({ d, v: d.pts[yr - Y0].v }))
          .sort((a, b) => b.v - a.v);
        showTip(
          e,
          `<b>${yr}</b><br>` +
            rows
              .map(
                (r) =>
                  `<i style="background:${r.d.s.c}"></i>${r.d.s.s}: ${fmt(
                    r.v,
                    ind,
                    mode
                  )}`
              )
              .join("<br>")
        );
      })
      .on("mouseleave", () => {
        cur.attr("opacity", 0);
        hideTip();
      });

    $("mapNote").textContent = st.sector
      ? `${SK[st.sector].n} is paired with BLS “${SK[st.sector].ind}” — an approximation, not an exact match.`
      : "Each sector is paired with one broad BLS industry — an approximation, not an exact match.";
  }

  // ---- view 3: timeline ----
  function drawTl() {
    const W = 1200;
    const H = 190;
    const m = { l: 100, r: 40 };
    const x = d3.scaleLinear([Y0, Y1], [m.l, W - m.r]);
    const lane = (c) => 28 + CATS.indexOf(c) * 38;
    const act = st.sector;

    const svg = d3.select("#tl").attr("viewBox", `0 0 ${W} ${H}`);
    svg.attr("class", "tl");
    svg.selectAll("*").remove();

    const ev = st.event && EV.find((e) => e.id === st.event);
    if (ev) {
      svg
        .append("rect")
        .attr("x", x(ev.y0 - 0.5))
        .attr("width", x(ev.y1 + 0.5) - x(ev.y0 - 0.5))
        .attr("y", 4)
        .attr("height", H - 34)
        .attr("fill", "var(--hl)");
    }

    CATS.forEach((c) => {
      svg
        .append("text")
        .attr("class", "lane")
        .attr("x", 0)
        .attr("y", lane(c) + 4)
        .text(c);
      svg
        .append("line")
        .attr("x1", m.l)
        .attr("x2", W - m.r)
        .attr("y1", lane(c))
        .attr("y2", lane(c))
        .attr("stroke", "var(--line)");
    });

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${H - 26})`)
      .call(d3.axisBottom(x).ticks(16).tickFormat(d3.format("d")));

    svg
      .append("line")
      .attr("x1", x(st.year))
      .attr("x2", x(st.year))
      .attr("y1", 4)
      .attr("y2", H - 26)
      .attr("stroke", "var(--ink)")
      .attr("stroke-dasharray", "4 3");

    const cnt = {};
    EV.filter((e) => st.cats.has(e.cat)).forEach((e) => {
      const n = (cnt[e.cat] = (cnt[e.cat] || 0) + 1);
      const rel = !act || e.sec.includes(act);
      const sel = st.event === e.id;
      const cx = x((e.y0 + e.y1) / 2);
      const cy = lane(e.cat);

      const g = svg
        .append("g")
        .style("cursor", "pointer")
        .attr("opacity", rel ? 1 : 0.25)
        .attr("tabindex", 0)
        .attr("role", "button")
        .attr("aria-label", e.n + ", " + e.d)
        .on("click", () => {
          st.event = st.event === e.id ? null : e.id;
          if (st.event) st.year = Math.min(Y1, e.y1);
          render();
        })
        .on("keydown", (ev2) => {
          if (ev2.key === "Enter" || ev2.key === " ") {
            ev2.preventDefault();
            g.dispatch("click");
          }
        })
        .on("mousemove", (ev2) => showTip(ev2, `<b>${e.n}</b><br>${e.d}`))
        .on("mouseleave", hideTip);

      if (e.y1 > e.y0) {
        g.append("line")
          .attr("x1", x(e.y0))
          .attr("x2", x(e.y1))
          .attr("y1", cy)
          .attr("y2", cy)
          .attr("stroke", CC[e.cat])
          .attr("stroke-width", 7)
          .attr("stroke-linecap", "round")
          .attr("opacity", 0.5);
      }

      g.append("circle")
        .attr("cx", cx)
        .attr("cy", cy)
        .attr("r", sel ? 9 : 6)
        .attr("fill", CC[e.cat])
        .attr("stroke", sel ? "var(--ink)" : "var(--pan)")
        .attr("stroke-width", sel ? 3 : 2);

      g.append("text")
        .attr("x", cx)
        .attr("y", n % 2 ? cy - 12 : cy + 20)
        .attr("text-anchor", "middle")
        .attr("font-weight", sel ? 700 : 400)
        .text(e.n);
    });
  }

  // ---- event detail ----
  function drawDetail() {
    const el = $("detail");
    const e = st.event && EV.find((q) => q.id === st.event);

    if (!e) {
      el.innerHTML =
        `<p class="note">Select a checkpoint to see its date, source and a before/after comparison.</p>`;
      return;
    }

    const yb = Math.max(Y0, e.y0 - 1);
    const ya = Math.min(Y1, e.y1 + 1);
    const secs =
      st.sector && e.sec.includes(st.sector) ? [st.sector] : e.sec;

    const ch = (k, f) => {
      const a = LAB[k][yb - Y0][f];
      const b = LAB[k][ya - Y0][f];
      const p = (b / a - 1) * 100;
      return (p >= 0 ? "+" : "") + p.toFixed(1) + "%";
    };

    el.innerHTML = `<h3>${e.n}</h3><div class="meta">${e.d} · ${e.cat} · Source: ${e.src}</div><p style="margin:0;max-width:70ch">${e.txt}</p>
<table><tr><th>Related sector</th><th>Index share, ${yb} → ${ya}</th><th>Employment</th><th>Weekly earnings</th></tr>
${secs
  .map(
    (k) =>
      `<tr><td>${SK[k].s}</td><td>${SH[yb][k].toFixed(1)}% → ${SH[ya][k].toFixed(
        1
      )}%</td><td>${ch(k, "emp")}</td><td>${ch(k, "wk")}</td></tr>`
  )
  .join("")}</table>
<p class="note">Changes between ${yb} and ${ya}. These show timing, not cause.</p>`;
  }

  function render() {
    controls();
    drawTree();
    drawLab();
    drawTl();
    drawDetail();
  }

  $("yr").oninput = (e) => {
    st.year = +e.target.value;
    render();
  };
  $("reset").onclick = () => {
    st = dflt();
    render();
  };
  $("go").onclick = () => {
    $("intro").style.display = "none";
  };

  render();
})();
