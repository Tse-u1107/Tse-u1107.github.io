(function () {
  const PERCENTILE_URL =
    "data/fred/Real hourly wage (2025$) - Hourly wage percentiles - Time Series.csv";
  const PERCENTILE_COLORS = { 10: "#d0457a", 50: "#2f6fdb", 90: "#e07b1f" };
  const visiblePercentiles = new Set([10, 50, 90]);
  const $ = (id) => document.getElementById(id);
  let percentiles = [];

  function tooltip(e, html) {
    const tip = $("tip");
    tip.innerHTML = html;
    tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 14;
    let y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  function hideTip() {
    $("tip").style.display = "none";
  }

  function parsePercentileCSV(csv) {
    const rows = csv.trim().split(/\r?\n/);
    const headers = rows[0].split(",").map((s) => s.replace(/^"|"$/g, ""));
    const columns = headers
      .map((name, i) => {
        const match = name.match(/^(\d+)(?:st|nd|rd|th) percentile/);
        return match ? { percentile: +match[1], index: i } : null;
      })
      .filter(Boolean);
    return rows
      .slice(1)
      .map((line) => {
        const cells = line.split(",");
        return {
          year: new Date(cells[0] + "T00:00:00Z").getUTCFullYear(),
          values: Object.fromEntries(
            columns.map((c) => [c.percentile, Number(cells[c.index])])
          ),
        };
      })
      .filter((row) => Number.isFinite(row.year));
  }

  function drawPercentileLegend() {
    const legend = $("wage-percentileLegend");
    if (!legend) return;
    legend.innerHTML = "";
    [10, 20, 30, 40, 50, 60, 70, 80, 90].forEach((p) => {
      const fixed = Boolean(PERCENTILE_COLORS[p]);
      const item = document.createElement(fixed ? "span" : "button");
      if (!fixed) {
        item.type = "button";
        item.setAttribute("aria-pressed", visiblePercentiles.has(p));
        item.onclick = () => {
          if (visiblePercentiles.has(p)) visiblePercentiles.delete(p);
          else visiblePercentiles.add(p);
          drawPercentileLegend();
          drawPercentileChart();
        };
      }
      const color = PERCENTILE_COLORS[p] || "#aeb4bd";
      item.className = "chip" + (visiblePercentiles.has(p) ? " on" : " off");
      item.innerHTML = '<i style="background:' + color + '"></i>' + p + "th";
      if (fixed) item.style.fontWeight = "600";
      legend.appendChild(item);
    });
  }

  function drawPercentileChart() {
    if (!percentiles.length) return;
    const svg = d3.select("#wage-percentileLine");
    if (!svg.node()) return;
    const r = svg.node().getBoundingClientRect();
    const W = Math.max(520, Math.round(r.width));
    const H = Math.max(280, Math.round(r.height));
    const margin = { l: 58, r: 18, t: 16, b: 36 };
    svg.attr("viewBox", "0 0 " + W + " " + H).selectAll("*").remove();
    const years = percentiles.map((row) => row.year);
    const allValues = percentiles
      .flatMap((row) => Object.values(row.values))
      .filter(Number.isFinite);
    const x = d3.scaleLinear(d3.extent(years), [margin.l, W - margin.r]);
    addEventStrips(svg, x, margin.t, H - margin.b);
    const y = d3
      .scaleLinear(d3.extent(allValues), [H - margin.b, margin.t])
      .nice();
    svg
      .append("g")
      .attr("class", "grid")
      .attr("transform", "translate(" + margin.l + ",0)")
      .call(
        d3
          .axisLeft(y)
          .ticks(5)
          .tickSize(-(W - margin.l - margin.r))
          .tickFormat((v) => "$" + v)
      );
    svg.selectAll(".grid .domain").remove();
    svg
      .append("g")
      .attr("class", "axis")
      .attr("transform", "translate(0," + (H - margin.b) + ")")
      .call(d3.axisBottom(x).ticks(10).tickFormat(d3.format("d")));
    const line = d3
      .line()
      .defined((d) => Number.isFinite(d.value))
      .x((d) => x(d.year))
      .y((d) => y(d.value));
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => ({
      percentile: p,
      color: PERCENTILE_COLORS[p] || "#aeb4bd",
      points: percentiles.map((row) => ({
        year: row.year,
        value: row.values[p],
      })),
    }));
    const shownValues = values.filter((series) =>
      visiblePercentiles.has(series.percentile)
    );
    shownValues.forEach((series) => {
      const highlighted = Boolean(PERCENTILE_COLORS[series.percentile]);
      svg
        .append("path")
        .datum(series.points)
        .attr("fill", "none")
        .attr("stroke", series.color)
        .attr("stroke-width", highlighted ? 3 : 1.4)
        .attr("opacity", highlighted ? 1 : 0.68)
        .attr("d", line);
    });
    const crosshair = svg.append("line")
      .attr("y1", margin.t)
      .attr("y2", H - margin.b)
      .attr("stroke", "var(--crosshair)")
      .attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "3 3")
      .attr("pointer-events", "none")
      .attr("opacity", 0);
    const overlay = svg
      .append("rect")
      .attr("x", margin.l)
      .attr("y", margin.t)
      .attr("width", W - margin.l - margin.r)
      .attr("height", H - margin.t - margin.b)
      .attr("fill", "transparent")
      .on("mousemove", (e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const year = Math.max(
          years[0],
          Math.min(
            years[years.length - 1],
            Math.round(
              x.invert(
                margin.l +
                  ((e.clientX - box.left) / box.width) *
                    (W - margin.l - margin.r)
              )
            )
          )
        );
        const row = percentiles.find((d) => d.year === year);
        if (!row) return;
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 1);
        tooltip(
          e,
          "<b>" +
            year +
            " · Real hourly wage (2025$)</b><br>" +
            shownValues
              .map(
                (series) =>
                  '<i style="background:' +
                  series.color +
                  '"></i>' +
                  series.percentile +
                  "th: $" +
                  row.values[series.percentile].toFixed(2)
              )
              .join("<br>")
        );
      })
      .on("mouseleave", () => {
        crosshair.attr("opacity", 0);
        hideTip();
      });
    overlay.raise();
  }

  const percentileChart = $("wage-percentileLine");
  if (percentileChart && window.ResizeObserver) {
    new ResizeObserver(drawPercentileChart).observe(percentileChart);
  }

  drawPercentileLegend();
  fetch(PERCENTILE_URL)
    .then((r) => {
      if (!r.ok) throw new Error("Failed to load wage percentile data");
      return r.text();
    })
    .then((csv) => {
      percentiles = parsePercentileCSV(csv);
      if ($("percentileNote")) {
        $("percentileNote").textContent = percentiles.length
          ? percentiles[0].year +
            "–" +
            percentiles[percentiles.length - 1].year +
            " · U.S. hourly wages adjusted to 2025 dollars"
          : "No wage percentile data available.";
      }
      drawPercentileChart();
    })
    .catch((err) => {
      console.error(err);
      if ($("percentileNote")) {
        $("percentileNote").textContent = "Could not load wage percentile data.";
      }
    });
})();
