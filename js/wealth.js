(function () {
  const files = {
    bottom50: "data/fred/wealth/Top050.csv",
    middle40: "data/fred/wealth/Top5090.csv",
    top1: "data/fred/wealth/Top1.csv",
  };
  const colors = { "Top 1%": "#d0457a", "Bottom 90%": "#2f6fdb" };
  const margin = { l: 72, r: 24, t: 18, b: 38 };
  const $ = (id) => document.getElementById(id);
  const parse = d3.utcParse("%Y-%m-%d");
  const load = (url) => d3.csv(url, row => ({ date: parse(row.observation_date), value: +Object.values(row)[1] })).then(rows => rows.filter(d => d.date && Number.isFinite(d.value)));

  Promise.all(Object.values(files).map(load)).then(([bottom50, middle40, top1]) => {
    const b50 = new Map(bottom50.map(d => [+d.date, d.value]));
    const m40 = new Map(middle40.map(d => [+d.date, d.value]));
    const t1 = new Map(top1.map(d => [+d.date, d.value]));
    const dates = Array.from(t1.keys()).filter(d => b50.has(d) && m40.has(d)).sort((a,b) => a-b);
    const series = [
      { name: "Top 1%", color: colors["Top 1%"], values: dates.map(d => ({ date: new Date(d), value: t1.get(d) / 1e6 })) },
      { name: "Bottom 90%", color: colors["Bottom 90%"], values: dates.map(d => ({ date: new Date(d), value: (b50.get(d) + m40.get(d)) / 1e6 })) },
    ];
    const crosshairCharts = [];
    function showCrosshair(date) {
      const nearest = d3.bisector(d => d.date).center(series[0].values, date);
      date = series[0].values[nearest].date;
      crosshairCharts.forEach(c => {
        const xPos = c.x(date);
        c.svg.selectAll("line.shared-crosshair").remove();
        c.svg.append("line").attr("class", "shared-crosshair").attr("x1", xPos).attr("x2", xPos)
          .attr("y1", c.top).attr("y2", c.bottom).attr("stroke", "var(--crosshair)").attr("stroke-width", 1.5)
          .attr("stroke-dasharray", "3 3").attr("pointer-events", "none");
      });
    }
    function clearCrosshair() {
      crosshairCharts.forEach(c => c.svg.selectAll("line.shared-crosshair").remove());
    }
    function showSharedTooltip(date, sourceSvg, sourceX, clientY) {
      const i = d3.bisector(d => d.date).center(series[0].values, date);
      const quarter = series[0].values[i].date;
      const sourceId = sourceSvg.attr("id");
      const focus = sourceId === "wealth-shareLine"
        ? new Set(["Top 1%", "Bottom 90%"])
        : new Set([smallSeries.find(s => s.id === sourceId)?.name]);
      const tip = $("tip");
      tip.innerHTML = `<b>${d3.utcFormat("%b %Y")(quarter)} · Wealth</b><br>` + [
        { name: "Top 1%", color: colors["Top 1%"], value: t1.get(+quarter) / 1e6 },
        { name: "Bottom 90%", color: colors["Bottom 90%"], value: (b50.get(+quarter) + m40.get(+quarter)) / 1e6 },
        { name: "Bottom 50%", color: "#2f6fdb", value: b50.get(+quarter) / 1e6 },
        { name: "Middle 40%", color: "#2a9d8f", value: m40.get(+quarter) / 1e6 },
      ].map(v => `<span class="wealth-tip-row ${focus.has(v.name) ? "is-focus" : "is-muted"}"><i style="background:${v.color}"></i>${v.name}: $${v.value.toFixed(2)}T</span>`).join("<br>");
      tip.style.display = "block";
      const rect = sourceSvg.node().getBoundingClientRect();
      const lineX = rect.left + (sourceX / (+sourceSvg.attr("viewBox").split(" ")[2])) * rect.width;
      const yPercent = Math.max(0.05, Math.min(0.85, (clientY - rect.top) / rect.height));
      tip.style.left = Math.min(lineX + 12, innerWidth - tip.offsetWidth - 8) + "px";
      tip.style.top = Math.max(8, Math.min(rect.top + yPercent * rect.height, innerHeight - tip.offsetHeight - 8)) + "px";
    }
    const smallSeries = [
      { id: "wealth-bottom50", name: "Bottom 50%", color: "#2f6fdb", values: dates.map(d => ({ date: new Date(d), value: b50.get(d) / 1e6 })) },
      { id: "wealth-middle40", name: "Middle 40%", color: "#2a9d8f", values: dates.map(d => ({ date: new Date(d), value: m40.get(d) / 1e6 })) },
      { id: "wealth-top1", name: "Top 1%", color: "#d0457a", values: dates.map(d => ({ date: new Date(d), value: t1.get(d) / 1e6 })) },
    ];
    $("wealthNote").textContent = `${d3.utcFormat("%b %Y")(new Date(dates[0]))}–${d3.utcFormat("%b %Y")(new Date(dates.at(-1)))} · trillions of dollars`;
    const svg = d3.select("#wealth-shareLine");
    function draw() {
      const box = svg.node().getBoundingClientRect(), W = Math.max(520, Math.round(box.width)), H = Math.max(320, Math.round(box.height));
      svg.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
      const x = d3.scaleTime(d3.extent(dates, d => new Date(d)), [margin.l, W-margin.r]);
      addEventStrips(svg, x, margin.t, H-margin.b, { timeScale: true });
      crosshairCharts[0] = { svg, x, top: margin.t, bottom: H-margin.b };
      const ymax = d3.max(series, s => d3.max(s.values, d => d.value)) * 1.08;
      const y = d3.scaleLinear([0, ymax], [H-margin.b, margin.t]).nice();
      svg.append("g").attr("class", "grid").attr("transform", `translate(${margin.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W-margin.l-margin.r)).tickFormat(v => `$${v}T`));
      svg.selectAll(".grid .domain").remove();
      svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H-margin.b})`).call(d3.axisBottom(x).ticks(10));
      const line = d3.line().x(d => x(d.date)).y(d => y(d.value));
      series.forEach(s => svg.append("path").datum(s.values).attr("fill", "none").attr("stroke", s.color).attr("stroke-width", 2.5).attr("d", line));
      const overlay = svg.append("rect").attr("x",margin.l).attr("y",margin.t).attr("width",W-margin.l-margin.r).attr("height",H-margin.t-margin.b).attr("fill","transparent").on("mousemove", e => {
        const rect = e.currentTarget.getBoundingClientRect();
        const date = x.invert(margin.l + ((e.clientX-rect.left)/rect.width)*(W-margin.l-margin.r));
        showCrosshair(date);
        showSharedTooltip(date, svg, margin.l + ((e.clientX-rect.left)/rect.width)*(W-margin.l-margin.r), e.clientY);
      }).on("mouseleave", () => { $("tip").style.display="none"; clearCrosshair(); });
      overlay.raise();
    }
    function drawSmallMultiples() {
      const max = d3.max(smallSeries, s => d3.max(s.values, d => d.value)) * 1.05;
      smallSeries.forEach(s => {
        const chart = d3.select("#" + s.id), box = chart.node().getBoundingClientRect();
        const W = Math.max(240, Math.round(box.width)), H = Math.max(220, Math.round(box.height));
        const m = { l: 36, r: 8, t: 10, b: 30 };
        chart.attr("viewBox", `0 0 ${W} ${H}`).selectAll("*").remove();
        const x = d3.scaleTime(d3.extent(dates, d => new Date(d)), [m.l, W-m.r]);
        addEventStrips(chart, x, m.t, H-m.b, { timeScale: true });
        const crosshairIndex = smallSeries.indexOf(s) + 1;
        crosshairCharts[crosshairIndex] = { svg: chart, x, top: m.t, bottom: H-m.b };
        const y = d3.scaleLinear([0, max], [H-m.b, m.t]).nice();
        chart.append("g").attr("class", "grid").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W-m.l-m.r)).tickFormat(v => `$${v}T`));
        chart.selectAll(".grid .domain").remove();
        chart.append("g").attr("class", "axis").attr("transform", `translate(0,${H-m.b})`).call(d3.axisBottom(x).ticks(4).tickFormat(d3.utcFormat("%Y")));
        const line = d3.line().x(d => x(d.date)).y(d => y(d.value));
        chart.append("path").datum(s.values).attr("fill", "none").attr("stroke", s.color).attr("stroke-width", 2).attr("d", line);
        const overlay = chart.append("rect").attr("x",m.l).attr("y",m.t).attr("width",W-m.l-m.r).attr("height",H-m.t-m.b).attr("fill","transparent").on("mousemove", e => {
          const rect = e.currentTarget.getBoundingClientRect();
          const date = x.invert(m.l + ((e.clientX-rect.left)/rect.width)*(W-m.l-m.r));
          showCrosshair(date);
          showSharedTooltip(date, chart, m.l + ((e.clientX-rect.left)/rect.width)*(W-m.l-m.r), e.clientY);
        }).on("mouseleave", () => { $("tip").style.display="none"; clearCrosshair(); });
        overlay.raise();
      });
    }
    draw(); drawSmallMultiples();
    const ro = new ResizeObserver(() => { draw(); drawSmallMultiples(); });
    ro.observe(svg.node());
    smallSeries.forEach(s => ro.observe(document.getElementById(s.id)));
  }).catch(err => { console.error(err); $("wealthNote").textContent = "Could not load wealth data."; });
})();
