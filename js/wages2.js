(function () {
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
  ];
  const LINE_M = { l: 72, r: 24, t: 18, b: 38 };
  const DUMB_M = { l: 168, r: 56, t: 28, b: 40 };
  const START_YEAR = 2007;
  const $ = (id) => document.getElementById(id);

  let rows = [];
  let employmentRows = [];
  let annualByGroup = new Map();
  let activeIndustry = null;
  let activeEmployment = null;
  let viewMode = "dumbbell"; // "dumbbell" | "line"
  let endYear = START_YEAR;

  function tip(e, html) {
    const el = $("tip");
    el.innerHTML = html;
    el.style.display = "block";
    el.style.left =
      Math.min(e.clientX + 14, innerWidth - el.offsetWidth - 8) + "px";
    el.style.top =
      Math.min(e.clientY + 14, innerHeight - el.offsetHeight - 8) + "px";
  }

  function hideTip() {
    $("tip").style.display = "none";
  }

  function setViewButtons() {
    const host = $("wageViewSeg");
    if (!host) return;
    host.innerHTML = "";
    [
      ["dumbbell", "Change since 2007"],
      ["line", "Trend"],
    ].forEach(([key, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.className = viewMode === key ? "on" : "";
      b.setAttribute("aria-pressed", viewMode === key ? "true" : "false");
      b.onclick = () => {
        viewMode = key;
        setViewButtons();
        draw();
      };
      host.appendChild(b);
    });
  }

  function updateNote() {
    const note = $("wageViewNote");
    const wageNote = $("wageNote");
    if (viewMode === "dumbbell") {
      const text = `Dumbbell · average hourly earnings in ${START_YEAR} vs ${endYear}`;
      if (note) note.textContent = text;
      if (wageNote) wageNote.textContent = text + " · BLS CES annual averages";
    } else if (rows.length) {
      const lo = d3.min(rows, (s) => d3.min(s.points, (p) => new Date(p.date)));
      const hi = d3.max(rows, (s) => d3.max(s.points, (p) => new Date(p.date)));
      const fmt = d3.timeFormat("%b %Y");
      const text = `Monthly hourly earnings · ${fmt(new Date(lo))}–${fmt(
        new Date(hi)
      )} · dollars per hour`;
      if (note) note.textContent = "Trend line · monthly BLS CES";
      if (wageNote) wageNote.textContent = text;
    }
  }

  function dumbbellRows() {
    return rows
      .map((s) => {
        const annual = annualByGroup.get(s.name) || [];
        const start =
          annual.find((p) => p.y === START_YEAR && Number.isFinite(p.hr)) ||
          annual.find((p) => p.y >= START_YEAR && Number.isFinite(p.hr));
        const endCandidates = annual.filter(
          (p) => Number.isFinite(p.hr) && p.y >= START_YEAR
        );
        const end = endCandidates.length
          ? endCandidates[endCandidates.length - 1]
          : null;
        if (!start || !end) return null;
        return {
          name: s.name,
          color: s.color,
          startYear: start.y,
          endYear: end.y,
          start: start.hr,
          end: end.hr,
          delta: end.hr - start.hr,
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.end - a.end);
  }

  function drawLine() {
    const svg = d3.select("#time-wageLine");
    const box = svg.node().getBoundingClientRect();
    const W = Math.max(520, Math.round(box.width));
    const H = Math.max(320, Math.round(box.height));
    const M = LINE_M;
    svg.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
    if (!rows.length) return;

    const dates = rows.flatMap((s) => s.points.map((p) => new Date(p.date)));
    const x = d3.scaleTime(d3.extent(dates), [M.l, W - M.r]);
    addEventStrips(svg, x, M.t, H - M.b, { timeScale: true });
    const ymax = d3.max(rows, (s) => d3.max(s.points, (p) => p.hr)) * 1.05;
    const y = d3.scaleLinear([0, ymax], [H - M.b, M.t]).nice();

    svg
      .append("g")
      .attr("transform", `translate(0,${H - M.b})`)
      .call(d3.axisBottom(x).ticks(Math.min(12, W / 90)));
    svg
      .append("g")
      .attr("transform", `translate(${M.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat((v) => `$${v}`));
    svg
      .append("g")
      .attr("class", "grid")
      .attr("transform", `translate(${M.l},0)`)
      .call(
        d3
          .axisLeft(y)
          .ticks(5)
          .tickSize(-(W - M.l - M.r))
          .tickFormat("")
      );
    svg.selectAll(".grid .domain").remove();
    svg.selectAll(".grid line").attr("stroke", "var(--line)");

    const line = d3
      .line()
      .x((p) => x(new Date(p.date)))
      .y((p) => y(p.hr));

    rows.forEach((s) => {
      svg
        .append("path")
        .datum(s.points)
        .attr("fill", "none")
        .attr("stroke", s.color)
        .attr("stroke-width", 2)
        .attr("opacity", !activeIndustry || activeIndustry === s.name ? 0.85 : 0.15)
        .attr("d", line);
    });

    const crosshair = svg.append("line")
      .attr("y1", M.t).attr("y2", H - M.b)
      .attr("stroke", "var(--crosshair)").attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "3 3").attr("pointer-events", "none")
      .attr("opacity", 0);
    svg
      .append("rect")
      .attr("x", M.l)
      .attr("y", M.t)
      .attr("width", W - M.l - M.r)
      .attr("height", H - M.t - M.b)
      .attr("fill", "transparent")
      .on("mousemove", (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const date = x.invert(
          x.range()[0] +
            ((e.clientX - rect.left) / rect.width) *
              (x.range()[1] - x.range()[0])
        );
        crosshair.attr("x1", x(date)).attr("x2", x(date)).attr("opacity", 1);
        const values = rows.map((s) => {
          const p = s.points.reduce(
            (best, point) =>
              Math.abs(new Date(point.date).getTime() - date.getTime()) <
              Math.abs(new Date(best.date).getTime() - date.getTime())
                ? point
                : best,
            s.points[0]
          );
          return { s, p };
        });
        const label = date.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        });
        tip(
          e,
          `<b>${label} · Hourly earnings</b><br>` +
            values
              .map(
                (v) =>
                  `<i style="background:${v.s.color}"></i>${v.s.name}: $${v.p.hr.toFixed(
                    2
                  )}`
              )
              .join("<br>")
        );
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
  }

  function drawDumbbell() {
    const svg = d3.select("#time-wageLine");
    const box = svg.node().getBoundingClientRect();
    const W = Math.max(520, Math.round(box.width));
    const data = dumbbellRows();
    const rowH = 34;
    const H = Math.max(
      320,
      DUMB_M.t + DUMB_M.b + Math.max(1, data.length) * rowH
    );
    const M = DUMB_M;
    svg.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
    if (!data.length) return;

    endYear = d3.max(data, (d) => d.endYear) || START_YEAR;

    const xMin = d3.min(data, (d) => Math.min(d.start, d.end));
    const xMax = d3.max(data, (d) => Math.max(d.start, d.end));
    const x = d3
      .scaleLinear([xMin * 0.96, xMax * 1.04], [M.l, W - M.r])
      .nice();
    const y = d3
      .scalePoint()
      .domain(data.map((d) => d.name))
      .range([M.t + 8, H - M.b - 8])
      .padding(0.5);

    svg
      .append("g")
      .attr("class", "grid")
      .attr("transform", `translate(0,${H - M.b})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(6)
          .tickSize(-(H - M.t - M.b))
          .tickFormat("")
      );
    svg.selectAll(".grid .domain").remove();
    svg.selectAll(".grid line").attr("stroke", "var(--line)");

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${H - M.b})`)
      .call(d3.axisBottom(x).ticks(6).tickFormat((v) => `$${v}`));

    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(${M.l},0)`)
      .call(d3.axisLeft(y).tickSize(0))
      .call((g) => g.select(".domain").remove());

    // Legend
    const legend = svg.append("g").attr("transform", `translate(${M.l}, 8)`);
    legend
      .append("circle")
      .attr("cx", 0)
      .attr("cy", 0)
      .attr("r", 5)
      .attr("fill", "var(--mut)");
    legend
      .append("text")
      .attr("x", 10)
      .attr("y", 4)
      .attr("fill", "var(--mut)")
      .attr("font-size", 11)
      .text(String(START_YEAR));
    legend
      .append("circle")
      .attr("cx", 58)
      .attr("cy", 0)
      .attr("r", 5)
      .attr("fill", "var(--ink)");
    legend
      .append("text")
      .attr("x", 68)
      .attr("y", 4)
      .attr("fill", "var(--mut)")
      .attr("font-size", 11)
      .text(String(endYear));

    const g = svg
      .selectAll("g.dumbbell")
      .data(data)
      .join("g")
      .attr("class", "dumbbell")
      .attr("opacity", (d) =>
        !activeIndustry || activeIndustry === d.name ? 1 : 0.18
      )
      .style("cursor", "pointer")
      .on("click", (_, d) => {
        activeIndustry = activeIndustry === d.name ? null : d.name;
        draw();
      })
      .on("mousemove", (e, d) => {
        const sign = d.delta >= 0 ? "+" : "";
        tip(
          e,
          `<b>${d.name}</b><br>${d.startYear}: $${d.start.toFixed(
            2
          )}/hr<br>${d.endYear}: $${d.end.toFixed(
            2
          )}/hr<br>Change: ${sign}$${d.delta.toFixed(2)} (${sign}${(
            (d.delta / d.start) *
            100
          ).toFixed(0)}%)`
        );
      })
      .on("mouseleave", hideTip);

    g.append("line")
      .attr("x1", (d) => x(d.start))
      .attr("x2", (d) => x(d.end))
      .attr("y1", (d) => y(d.name))
      .attr("y2", (d) => y(d.name))
      .attr("stroke", (d) => d.color)
      .attr("stroke-width", 3)
      .attr("stroke-linecap", "round")
      .attr("opacity", 0.55);

    g.append("circle")
      .attr("cx", (d) => x(d.start))
      .attr("cy", (d) => y(d.name))
      .attr("r", 5.5)
      .attr("fill", "var(--pan)")
      .attr("stroke", (d) => d.color)
      .attr("stroke-width", 2.5);

    g.append("circle")
      .attr("cx", (d) => x(d.end))
      .attr("cy", (d) => y(d.name))
      .attr("r", 5.5)
      .attr("fill", (d) => d.color)
      .attr("stroke", "var(--pan)")
      .attr("stroke-width", 1.5);

    g.append("text")
      .attr("x", (d) => x(d.end) + 8)
      .attr("y", (d) => y(d.name) + 4)
      .attr("fill", "var(--mut)")
      .attr("font-size", 11)
      .text((d) => `$${(d.delta >= 0 ? "+" : "") + d.delta.toFixed(1)}`);
  }

  function drawEmployment() {
    const svg = d3.select("#time-employmentLine");
    if (!svg.node()) return;
    const box = svg.node().getBoundingClientRect();
    const W = Math.max(520, Math.round(box.width));
    const H = Math.max(320, Math.round(box.height));
    const M = LINE_M;
    svg.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
    if (!employmentRows.length) return;

    const dates = employmentRows.flatMap((s) =>
      s.points.map((p) => new Date(p.date))
    );
    const x = d3.scaleTime(d3.extent(dates), [M.l, W - M.r]);
    addEventStrips(svg, x, M.t, H - M.b, { timeScale: true });
    const ymax =
      d3.max(employmentRows, (s) => d3.max(s.points, (p) => p.emp)) * 1.05;
    const y = d3.scaleLinear([0, ymax], [H - M.b, M.t]).nice();

    svg
      .append("g")
      .attr("transform", `translate(0,${H - M.b})`)
      .call(d3.axisBottom(x).ticks(Math.min(12, W / 90)));
    svg
      .append("g")
      .attr("transform", `translate(${M.l},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${v}M`));
    svg
      .append("g")
      .attr("class", "grid")
      .attr("transform", `translate(${M.l},0)`)
      .call(
        d3
          .axisLeft(y)
          .ticks(5)
          .tickSize(-(W - M.l - M.r))
          .tickFormat("")
      );
    svg.selectAll(".grid .domain").remove();
    svg.selectAll(".grid line").attr("stroke", "var(--line)");

    const line = d3
      .line()
      .x((p) => x(new Date(p.date)))
      .y((p) => y(p.emp));

    employmentRows.forEach((s) => {
      svg
        .append("path")
        .datum(s.points)
        .attr("fill", "none")
        .attr("stroke", s.color)
        .attr("stroke-width", 2)
        .attr(
          "opacity",
          !activeEmployment || activeEmployment === s.name ? 0.85 : 0.15
        )
        .attr("d", line);
    });

    const crosshair = svg.append("line")
      .attr("y1", M.t).attr("y2", H - M.b)
      .attr("stroke", "var(--crosshair)").attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "3 3").attr("pointer-events", "none")
      .attr("opacity", 0);
    svg
      .append("rect")
      .attr("x", M.l)
      .attr("y", M.t)
      .attr("width", W - M.l - M.r)
      .attr("height", H - M.t - M.b)
      .attr("fill", "transparent")
      .on("mousemove", (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const date = x.invert(
          x.range()[0] +
            ((e.clientX - rect.left) / rect.width) *
              (x.range()[1] - x.range()[0])
        );
        crosshair.attr("x1", x(date)).attr("x2", x(date)).attr("opacity", 1);
        const values = employmentRows.map((s) => {
          const p = s.points.reduce(
            (best, point) =>
              Math.abs(new Date(point.date).getTime() - date.getTime()) <
              Math.abs(new Date(best.date).getTime() - date.getTime())
                ? point
                : best,
            s.points[0]
          );
          return { s, p };
        });
        const label = date.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        });
        tip(
          e,
          `<b>${label} · Employment</b><br>` +
            values
              .map(
                (v) =>
                  `<i style="background:${v.s.color}"></i>${v.s.name}: ${v.p.emp.toFixed(
                    2
                  )} million jobs`
              )
              .join("<br>")
        );
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
  }

  function draw() {
    updateNote();
    if (viewMode === "dumbbell") drawDumbbell();
    else drawLine();
    drawEmployment();
  }

  setViewButtons();

  fetch("data/bls/processed/labor_data.json")
    .then((r) => r.json())
    .then((data) => {
      const monthly = data.monthly_hourly_series || {};
      const annual = data.series || {};
      const mapping = data.french_to_bls_group || {};
      const groups = new Map();
      Object.entries(mapping).forEach(([industry, group]) => {
        if (!groups.has(group) && monthly[industry]) {
          groups.set(group, industry);
        }
      });

      rows = Array.from(groups, ([name, industry], i) => ({
        name,
        color: COLORS[i % COLORS.length],
        points: monthly[industry],
      }));

      annualByGroup = new Map();
      groups.forEach((industry, name) => {
        annualByGroup.set(name, annual[industry] || []);
      });

      const legend = $("wageLegend");
      if (legend) {
        legend.innerHTML = "";
        rows.forEach((s) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chip";
          b.innerHTML = `<i style="background:${s.color}"></i>${s.name}`;
          b.onclick = () => {
            activeIndustry = activeIndustry === s.name ? null : s.name;
            draw();
          };
          legend.appendChild(b);
        });
      }

      const employment = data.monthly_employment_series || {};
      employmentRows = Array.from(groups, ([name, industry], i) => ({
        name,
        color: COLORS[i % COLORS.length],
        points: employment[industry] || [],
      }));

      const empLegend = $("employment2Legend");
      if (empLegend) {
        empLegend.innerHTML = "";
        employmentRows.forEach((s) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "chip";
          b.innerHTML = `<i style="background:${s.color}"></i>${s.name}`;
          b.onclick = () => {
            activeEmployment = activeEmployment === s.name ? null : s.name;
            draw();
          };
          empLegend.appendChild(b);
        });
      }

      if ($("employment2Note")) {
        $("employment2Note").textContent =
          "Monthly seasonally adjusted employment · millions of jobs";
      }

      draw();
    })
    .catch((err) => {
      console.error(err);
      if ($("wageNote")) $("wageNote").textContent = "Could not load monthly wage data.";
      if ($("wageViewNote"))
        $("wageViewNote").textContent = "Could not load wage data.";
    });

  if (window.ResizeObserver) {
    const ro = new ResizeObserver(draw);
    if ($("time-wageLine")) ro.observe($("time-wageLine"));
    if ($("time-employmentLine")) ro.observe($("time-employmentLine"));
  }
})();
