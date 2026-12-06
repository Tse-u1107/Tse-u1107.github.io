(function () {
  const Y0 = 1995;
  const Y1 = 2025;
  const DOMINANCE_URL = "data/industry_dominance_49.json";
  const LABOR_URL = "data/bls/processed/labor_data.json";
  const SUB_TIP_LIMIT = 8;
  // Shared time axis so the labor chart and timeline line up when stacked.
  const TIME_W = 1200;
  const TIME_M = { l: 100, r: 40 };

  // Stable palette for up to 49 industries (cycles if needed).
  const COLORS = [
    "#2f6fdb",
    "#d0457a",
    "#2a9d8f",
    "#8e5bd6",
    "#e07b1f",
    "#5f7087",
    "#4e9f3d",
    "#9a6b3a",
    "#b8860b",
    "#17a2b8",
    "#a34c4c",
    "#6b7280",
    "#2563eb",
    "#db2777",
    "#059669",
    "#7c3aed",
    "#ea580c",
    "#475569",
    "#65a30d",
    "#a16207",
    "#0891b2",
    "#be123c",
    "#4338ca",
    "#c026d3",
    "#0d9488",
    "#ca8a04",
    "#dc2626",
    "#0284c7",
    "#9333ea",
    "#16a34a",
    "#b45309",
    "#4f46e5",
    "#e11d48",
    "#0f766e",
    "#7e22ce",
    "#c2410c",
    "#1d4ed8",
    "#a21caf",
    "#15803d",
    "#92400e",
    "#0369a1",
    "#9f1239",
    "#5b21b6",
    "#b91c1c",
    "#047857",
    "#6d28d9",
    "#9a3412",
    "#1e40af",
    "#86198f",
  ];

  let S = [];
  let SK = {};

  // Event sector tags use Ken French 49 short codes.
  const EV = [
    {
      id: "netscape",
      n: "Netscape IPO",
      y0: 1995,
      y1: 1995,
      d: "August 9, 1995",
      cat: "Technology",
      sec: ["Softw", "Hardw", "Telcm"],
      txt: "Netscape’s first trading day became a visible marker of investor demand for commercial internet companies. The IPO date is context for the technology sectors, not a labor-market turning point by itself.",
      sources: [{ label: "The Washington Post, Aug. 10, 1995", url: "https://www.washingtonpost.com/archive/business/1995/08/10/new-issue-lifts-nasdaq/583a843c-7824-43db-9dd1-2ce1f5110587/" }],
    },
    {
      id: "wto",
      n: "China joins WTO",
      y0: 2001,
      y1: 2001,
      d: "December 11, 2001",
      cat: "Policy",
      sec: ["Mach", "Steel", "Txtls"],
      txt: "China became a WTO member. This is a dated trade-policy marker for manufacturing and trade exposure; it does not isolate the effect on U.S. payrolls.",
      sources: [{ label: "WTO: China and the WTO", url: "https://www.wto.org/english/thewto_e/countries_e/china_e.htm" }],
    },
    {
      id: "dotcom",
      n: "2001 recession",
      y0: 2001,
      y1: 2001,
      d: "March–November 2001",
      cat: "Economy",
      sec: ["Softw", "Hardw", "Telcm"],
      txt: "The NBER dates the U.S. recession from March through November 2001. This gives a precise economy-wide comparison window near the dot-com downturn without treating the two as the same event.",
      sources: [{ label: "NBER business cycle dates", url: "https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions" }],
    },
    {
      id: "sox",
      n: "Sarbanes–Oxley",
      y0: 2002,
      y1: 2002,
      d: "July 30, 2002",
      cat: "Policy",
      sec: ["Banks", "Fin"],
      txt: "New corporate governance and reporting rules for public companies.",
      sources: [{ label: "SEC statement on the signing of Sarbanes–Oxley", url: "https://www.sec.gov/newsroom/press-releases/2002-118-statement-commission-regarding-public-company-accounting-oversight-board" }],
    },
    {
      id: "aws",
      n: "Cloud launches",
      y0: 2006,
      y1: 2006,
      d: "March 2006",
      cat: "Technology",
      sec: ["Softw", "Hardw"],
      txt: "Amazon S3 launched as a web service. This marks the commercial availability of one cloud infrastructure service, rather than the start of cloud computing as a whole.",
      sources: [{ label: "AWS launch announcement", url: "https://aws.amazon.com/blogs/aws/amazon_s3/" }],
    },
    {
      id: "iphone",
      n: "iPhone release",
      y0: 2007,
      y1: 2007,
      d: "June 29, 2007",
      cat: "Technology",
      sec: ["Hardw", "Chips", "Telcm", "Rtail"],
      txt: "The first iPhone went on sale in the United States, a concrete product milestone for hardware, semiconductor, telecom, and retail industries.",
      sources: [{ label: "Apple: iPhone premieres June 29, 2007", url: "https://www.apple.com/newsroom/2007/06/28iPhone-Premieres-This-Friday-Night-at-Apple-Retail-Stores/" }],
    },
    {
      id: "gfc",
      n: "Financial crisis",
      y0: 2007,
      y1: 2009,
      d: "Dec 2007 – Jun 2009",
      cat: "Economy",
      sec: ["Banks", "Fin", "RlEst", "Insur"],
      txt: "The NBER dates the Great Recession from December 2007 through June 2009. The window is useful for comparing financial, insurance, and real-estate payrolls around a documented contraction.",
      sources: [{ label: "NBER business cycle dates", url: "https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions" }],
    },
    {
      id: "dodd",
      n: "Dodd–Frank",
      y0: 2010,
      y1: 2010,
      d: "July 21, 2010",
      cat: "Policy",
      sec: ["Banks", "Fin", "Insur"],
      txt: "The Dodd–Frank Act was signed into law after the financial crisis, providing a precise policy checkpoint for financial-sector comparisons.",
      sources: [{ label: "Public Law 111-203 (GovInfo)", url: "https://www.govinfo.gov/app/details/PLAW-111publ203" }],
    },
    {
      id: "covid",
      n: "COVID-19 recession",
      y0: 2020,
      y1: 2020,
      d: "Feb – Apr 2020",
      cat: "Economy",
      sec: ["Rtail", "Meals", "Oil", "Trans"],
      txt: "The NBER dates the recession from February to April 2020. BLS reported 20.5 million fewer nonfarm payroll jobs in April; leisure and hospitality alone fell by 7.7 million, directly linking this checkpoint to the mapped service industries.",
      sources: [
        { label: "NBER business cycle dates", url: "https://www.nber.org/research/data/us-business-cycle-expansions-and-contractions" },
        { label: "BLS April 2020 employment FAQ", url: "https://www.bls.gov/bls/employment-situation-covid19-faq-april-2020.htm" },
      ],
    },
    {
      id: "gpt",
      n: "ChatGPT release",
      y0: 2022,
      y1: 2022,
      d: "November 30, 2022",
      cat: "Technology",
      sec: ["Softw", "Chips"],
      txt: "OpenAI introduced ChatGPT as a research preview. This is a dated technology milestone; the checkpoint does not claim that it caused observed employment changes.",
      sources: [{ label: "OpenAI launch post", url: "https://openai.com/index/chatgpt/" }],
    },
    {
      id: "lay",
      n: "Tech layoffs",
      y0: 2022,
      y1: 2023,
      d: "2022–2023",
      cat: "Layoffs",
      sec: ["Softw", "Hardw", "Chips"],
      txt: "Meta announced plans to cut more than 11,000 roles in November 2022. Separately, BLS recorded an 83,000 decline in Information employment during 2023 after a 127,000 increase in 2022. The industry total includes more than tech firms, so it is context rather than a direct count of tech layoffs.",
      sources: [
        { label: "Meta employee announcement, Nov. 9, 2022", url: "https://about.fb.com/news/2022/11/mark-zuckerberg-layoff-message-to-employees/" },
        { label: "BLS: Employment in 2023", url: "https://www.bls.gov/opub/mlr/2024/article/employment-continues-to-expand-in-2023-though-at-a-slower-pace-than-in-the-previous-2-years.htm" },
      ],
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

  let LAB = {};
  let LABOR_MAPPING = {};
  let SH = {};
  let TOT = {};

  function buildSectors(industries, laborPayload) {
    LAB = laborPayload.series || {};
    LABOR_MAPPING = laborPayload.french_to_bls_group || {};
    S = industries.map((row, i) => ({
      k: row.k,
      n: row.n,
      s: row.s || row.k,
      subs: row.subs || [],
      blsGroup: LABOR_MAPPING[row.k] || null,
      c: COLORS[i % COLORS.length],
    }));
    SK = Object.fromEntries(S.map((s) => [s.k, s]));
  }

  function laborValue(k, year, indicator) {
    const point = LAB[k]?.find((entry) => entry.y === year);
    return point && Number.isFinite(point[indicator]) ? point[indicator] : null;
  }

  function laborGroups() {
    const groups = new Map();
    Object.entries(LABOR_MAPPING).forEach(([french, group]) => {
      if (LAB[french] && !groups.has(group)) groups.set(group, french);
    });
    return Array.from(groups, ([name, french], i) => ({
      name,
      french,
      color: COLORS[i % COLORS.length],
    }));
  }

  function laborBaselineYear(indicator) {
    const mapped = laborGroups();
    for (let year = Y0; year <= Y1; year += 1) {
      if (
        mapped.length &&
        mapped.every((group) => laborValue(group.french, year, indicator) !== null)
      ) {
        return year;
      }
    }
    return null;
  }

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

  const yearData = (y) => {
    if (SH[y]) return { shares: SH[y], total: TOT[y] };
    const keys = Object.keys(SH)
      .map(Number)
      .sort((a, b) => a - b);
    if (!keys.length) return { shares: {}, total: 0 };
    let best = keys[0];
    for (const k of keys) {
      if (Math.abs(k - y) < Math.abs(best - y)) best = k;
    }
    return { shares: SH[best], total: TOT[best] };
  };

  function subLines(subs) {
    if (!subs || !subs.length) return "";
    const shown = subs.slice(0, SUB_TIP_LIMIT);
    const extra = subs.length - shown.length;
    return (
      `<div class="tip-subs">` +
      shown.map((s) => `· ${s}`).join("<br>") +
      (extra > 0 ? `<br>· +${extra} more` : "") +
      `</div>`
    );
  }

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
      {
        abs: "Actual",
        pct: `Change since ${laborBaselineYear(st.ind) ?? "first available year"}`,
      },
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
      b.title = s.n;
      b.className =
        "chip" +
        (st.sector === s.k ? " on" : "") +
        (act && !act.includes(s.k) ? " off" : "");
      b.innerHTML = `<i style="background:${s.c}"></i>${s.s}`;
      b.onclick = () => pickSector(s.k);
      sc.appendChild(b);
    });
  }

  function drawTree() {
    const y = st.year;
    const { shares: sh, total: Tmillions } = yearData(y);
    const Ttrillions = Tmillions / 1e6;
    const W = 560;
    const H = 400;
    const act = active();

    $("treeNote").textContent = `${y} · total ≈ $${Ttrillions.toFixed(1)}T (Ken French 49)`;

    const root = d3
      .hierarchy({ children: S.map((s) => ({ s, v: sh[s.k] || 0 })) })
      .sum((d) => d.v || 0)
      .sort((a, b) => b.value - a.value);

    d3.treemap().size([W, H]).paddingInner(2).round(true)(root);

    const svg = d3.select("#tree").attr("viewBox", `0 0 ${W} ${H}`);
    svg.selectAll("*").remove();

    const base = yearData(Y0).shares;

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
        const p = sh[s.k] || 0;
        const p0 = base[s.k] || 0;
        showTip(
          e,
          `<b>${s.n}</b> <span class="tip-code">(${s.s})</span><br>` +
            `$${((p * Ttrillions) / 100).toFixed(2)}T · ${p.toFixed(
              1
            )}% of US equity market<br>` +
            `${p - p0 >= 0 ? "+" : ""}${(p - p0).toFixed(1)} pts since ${Y0}` +
            subLines(s.subs)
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

    g.filter((d) => d.x1 - d.x0 > 52 && d.y1 - d.y0 > 28).each(function (d) {
      const t = d3.select(this);
      const big = d.x1 - d.x0 > 120 && d.y1 - d.y0 > 70;
      const pct = sh[d.data.s.k] || 0;
      t.append("text")
        .attr("x", 6)
        .attr("y", big ? 22 : 16)
        .attr("fill", "#fff")
        .attr("font-size", big ? 15 : 11)
        .attr("font-weight", 600)
        .attr("opacity", !act || act.includes(d.data.s.k) ? 1 : 0.5)
        .text(d.data.s.s);
      if (d.x1 - d.x0 > 52 && d.y1 - d.y0 > 36) {
        t.append("text")
          .attr("x", 6)
          .attr("y", big ? 42 : 30)
          .attr("fill", "#fff")
          .attr("font-size", big ? 18 : 11)
          .attr("font-weight", big ? 700 : 400)
          .attr("opacity", !act || act.includes(d.data.s.k) ? 1 : 0.5)
          .text(pct.toFixed(1) + "%");
      }
    });
  }

  function drawLab() {
    if (!S.length) return;
    const W = TIME_W;
    const H = 400;
    const m = { l: TIME_M.l, r: TIME_M.r, t: 10, b: 28 };
    const ind = st.ind;
    const mode = st.mode;
    const act = active();
    const activeGroups = act
      ? Array.from(new Set(act.map((k) => LABOR_MAPPING[k]).filter(Boolean)))
      : null;
    const baselineYear = laborBaselineYear(ind);

    $("labTitle").textContent =
      IND[st.ind] +
      (mode === "pct" ? `, change since ${baselineYear ?? "first available year"}` : "");
    $("labNote").textContent =
      UNIT[ind] + (mode === "abs" && ind === "emp" ? " · log scale" : "");

    const series = laborGroups().map((group) => {
      const baseline =
        (baselineYear !== null && laborValue(group.french, baselineYear, ind)) ??
        LAB[group.french].find((point) => Number.isFinite(point[ind]))?.[ind];
      return {
        group: group.name,
        color: group.color,
        pts: LAB[group.french].map((point) => {
          const raw = Number.isFinite(point[ind]) ? point[ind] : null;
          return {
            y: point.y,
            v:
              raw === null
                ? null
                : mode === "abs"
                  ? raw
                  : Number.isFinite(baseline) && baseline !== 0
                    ? raw / baseline - 1
                    : null,
          };
        }),
      };
    });

    const all = series.flatMap((d) => d.pts.map((p) => p.v).filter(Number.isFinite));
    if (!all.length) return;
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
      .defined((p) => Number.isFinite(p.v))
      .x((p) => x(p.y))
      .y((p) => y(p.v));

    series.forEach((d) => {
      const on = !activeGroups || activeGroups.includes(d.group);
      svg
        .append("path")
        .attr("d", ln(d.pts))
        .attr("fill", "none")
        .attr("stroke", d.color)
        .attr("stroke-width", on && activeGroups ? 2.6 : 1.2)
        .attr("opacity", on ? (activeGroups ? 1 : 0.72) : 0.08);
    });

    if (activeGroups) {
      activeGroups.forEach((group) => {
        const d = series.find((q) => q.group === group);
        if (!d) return;
        const p = d.pts[d.pts.length - 1];
        svg
          .append("text")
          .attr("x", W - m.r - 4)
          .attr("y", y(p.v) - 7)
          .attr("text-anchor", "end")
          .attr("font-size", 11)
          .attr("font-weight", 600)
          .attr("fill", d.color)
          .text(d.group);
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
          .filter((d) => !activeGroups || activeGroups.includes(d.group))
          .map((d) => ({ d, v: d.pts.find((point) => point.y === yr)?.v }))
          .filter((row) => Number.isFinite(row.v))
          .sort((a, b) => b.v - a.v)
          .slice(0, 12);
        showTip(
          e,
          `<b>${yr}</b><br>` +
            (rows.length
              ? rows.map(
                (r) =>
                  `<i style="background:${r.d.color}"></i>${r.d.group}: ${fmt(
                    r.v,
                    ind,
                    mode
                  )}`
              )
              .join("<br>")
              : "No BLS observation for this year and measure.")
        );
      })
      .on("mouseleave", () => {
        cur.attr("opacity", 0);
        hideTip();
      });

    $("mapNote").textContent = st.sector
      ? LABOR_MAPPING[st.sector]
        ? `${SK[st.sector].n} uses the BLS ${LABOR_MAPPING[st.sector]} aggregate. This is a broad industry match.`
        : `${SK[st.sector].n} has no matching series in the selected BLS payroll groups.`
      : "BLS CES annual averages. Mapped French industries share their broader BLS group series; earnings begin in 2007. Agriculture and Other have no BLS match.";
  }

  function drawTl() {
    const W = TIME_W;
    const H = 190;
    const m = { l: TIME_M.l, r: TIME_M.r };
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
    const shB = yearData(yb).shares;
    const shA = yearData(ya).shares;

    const ch = (k, f) => {
      if (!LAB[k]) return "—";
      const a = laborValue(k, yb, f);
      const b = laborValue(k, ya, f);
      if (a === null || b === null || a === 0) return "—";
      const p = (b / a - 1) * 100;
      return (p >= 0 ? "+" : "") + p.toFixed(1) + "%";
    };

    const sources = (e.sources || [])
      .map((source) => `<a href="${source.url}" target="_blank" rel="noopener noreferrer">${source.label}</a>`)
      .join(" · ");
    el.innerHTML = `<h3>${e.n}</h3><div class="meta">${e.d} · ${e.cat} · Source: ${sources}</div><p style="margin:0;max-width:70ch">${e.txt}</p>
<table><tr><th>Related sector</th><th>Market share, ${yb} → ${ya}</th><th>Employment</th><th>Weekly earnings</th></tr>
${secs
  .map((k) => {
    const label = SK[k] ? SK[k].s : k;
    return `<tr><td>${label}</td><td>${(shB[k] || 0).toFixed(1)}% → ${(
      shA[k] || 0
    ).toFixed(1)}%</td><td>${ch(k, "emp")}</td><td>${ch(k, "wk")}</td></tr>`;
  })
  .join("")}</table>
<p class="note">Market shares from Ken French (firms × avg size). Labor figures are BLS CES broad-group observations mapped to these industries. Timing, not cause.</p>`;
  }

  function render() {
    if (!S.length) return;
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

  Promise.all([
    fetch(DOMINANCE_URL).then((r) => {
      if (!r.ok) throw new Error("Failed to load industry dominance data");
      return r.json();
    }),
    fetch(LABOR_URL).then((r) => {
      if (!r.ok) throw new Error("Failed to load BLS labor data");
      return r.json();
    }),
  ])
    .then(([payload, laborPayload]) => {
      buildSectors(payload.industries || [], laborPayload);
      SH = {};
      TOT = {};
      Object.entries(payload.years || {}).forEach(([y, row]) => {
        const yi = +y;
        SH[yi] = row.shares;
        TOT[yi] = row.total;
      });
      render();
    })
    .catch((err) => {
      console.error(err);
      $("treeNote").textContent = "Could not load visualization data.";
    });
})();
