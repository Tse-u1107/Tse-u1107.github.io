(() => {
  const DATA_URL = "data/standard-of-living/processed/climax.json";
  const COLORS = {
    home: "#277da1",
    income: "#55915a",
    gap: "#cf6534",
    severe: "#173a63",
    moderate: "#78a9c7",
  };
  const tip = document.getElementById("tip");

  function showTip(event, html) {
    tip.innerHTML = html;
    tip.style.display = "block";
    const bounds = tip.getBoundingClientRect();
    const left = Math.min(event.clientX + 12, innerWidth - bounds.width - 8);
    const top = Math.min(event.clientY + 12, innerHeight - bounds.height - 8);
    tip.style.left = Math.max(8, left) + "px";
    tip.style.top = Math.max(8, top) + "px";
  }

  function hideTip() {
    tip.style.display = "none";
  }

  function setLegend(id, entries) {
    document.getElementById(id).innerHTML = entries
      .map(([label, color]) => `<span><i style="background:${color}"></i>${label}</span>`)
      .join("");
  }

  function drawAffordability(data) {
    const node = document.getElementById("climax-affordability");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 12, right: 104, bottom: 34, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.affordability;
    const x = d3.scaleLinear()
      .domain(d3.extent(rows, d => d.year))
      .range([margin.left, plotRight]);
    const top = d3.max(rows, d => Math.max(d.homePriceIndex, d.realIncomeIndex, d.priceToIncomeIndex));
    const y = d3.scaleLinear()
      .domain([80, top * 1.1])
      .nice(5)
      .range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();

    const ticks = y.ticks(5);
    svg.append("g")
      .attr("class", "climax-gridlines")
      .selectAll("line")
      .data(ticks)
      .join("line")
      .attr("x1", margin.left)
      .attr("x2", plotRight)
      .attr("y1", d => y(d))
      .attr("y2", d => y(d));
    svg.append("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", y(100)).attr("y2", y(100))
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "3 3");

    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(7).tickFormat(d3.format("d")));
    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => Math.round(d)));

    const series = [
      { key: "homePriceIndex", label: "Home price index", color: COLORS.home },
      { key: "realIncomeIndex", label: "Real median income", color: COLORS.income },
      { key: "priceToIncomeIndex", label: "Price-to-income index", color: COLORS.gap },
    ];
    const line = d3.line().x(d => x(d.year)).y(d => y(d.value));
    series.forEach(item => {
      const points = rows.map(row => ({ year: row.year, value: row[item.key] }));
      svg.append("path")
        .datum(points)
        .attr("fill", "none")
        .attr("stroke", item.color)
        .attr("stroke-width", item.key === "priceToIncomeIndex" ? 2.8 : 2.2)
        .attr("d", line);
      const last = points[points.length - 1];
      svg.append("circle")
        .attr("cx", x(last.year)).attr("cy", y(last.value)).attr("r", 3.2)
        .attr("fill", item.color);
    });

    const labels = series.map(item => ({
      ...item,
      value: rows[rows.length - 1][item.key],
    })).sort((a, b) => y(a.value) - y(b.value));
    labels.forEach((item, i) => {
      const offset = i > 0 && y(item.value) - y(labels[i - 1].value) < 15 ? 11 : 0;
      svg.append("text")
        .attr("class", "climax-label")
        .attr("x", plotRight + 7)
        .attr("y", y(item.value) + 4 + offset)
        .attr("fill", item.color)
        .text(Math.round(item.value));
    });

    const crosshair = svg.append("line")
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3")
      .attr("opacity", 0);
    svg.append("rect")
      .attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left)
      .attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const year = Math.max(rows[0].year, Math.min(rows[rows.length - 1].year, Math.round(x.invert(px))));
        const row = rows[year - rows[0].year];
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br>` + series.map(item =>
          `<span style="color:${item.color}">●</span> ${item.label}: ${row[item.key].toFixed(1)}`
        ).join("<br>"));
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });

    setLegend("climax-affordabilityLegend", series.map(item => [item.label, item.color]));
  }

  function drawRentBurden(data) {
    const node = document.getElementById("climax-rent");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 12, right: 16, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.renterCostBurden;
    const x = d3.scaleLinear().domain([2000.5, 2024.5]).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 25]).range([height - margin.bottom, margin.top]);
    const barWidth = (plotRight - margin.left) / 24 * 0.66;
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();

    const yTicks = d3.range(0, 26, 5);
    svg.append("g")
      .attr("class", "climax-gridlines")
      .selectAll("line")
      .data(yTicks)
      .join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([2001, 2004, 2007, 2010, 2013, 2016, 2019, 2021, 2024]).tickFormat(d3.format("d")));
    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => d === 0 ? "0" : `${d}M`));

    const gapX = x(2020);
    svg.append("line")
      .attr("x1", gapX).attr("x2", gapX)
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "2 3").attr("opacity", 0.7);
    svg.append("text")
      .attr("class", "climax-gap-label")
      .attr("x", gapX).attr("y", margin.top + 10)
      .attr("text-anchor", "middle")
      .text("2020 omitted");

    const groups = svg.selectAll("g.renter-bar")
      .data(rows)
      .join("g")
      .attr("class", "renter-bar")
      .attr("tabindex", 0)
      .attr("role", "img")
      .attr("aria-label", d => `${d.year}: ${d.total.toFixed(1)} million renter households cost-burdened`)
      .on("mousemove", (event, d) => showTip(event,
        `<b>${d.year}</b><br>Total cost-burdened: ${d.total.toFixed(1)}M` +
        `<br>Severe (&gt;50%): ${d.severe.toFixed(1)}M` +
        `<br>Moderate (30–50%): ${d.moderate.toFixed(1)}M`))
      .on("mouseleave", hideTip)
      .on("focus", function (event, d) {
        const point = this.getBoundingClientRect();
        showTip({ clientX: point.left + point.width / 2, clientY: point.top },
          `<b>${d.year}</b><br>Total cost-burdened: ${d.total.toFixed(1)}M` +
          `<br>Severe (&gt;50%): ${d.severe.toFixed(1)}M` +
          `<br>Moderate (30–50%): ${d.moderate.toFixed(1)}M`);
      })
      .on("blur", hideTip);
    groups.append("rect")
      .attr("x", d => x(d.year) - barWidth / 2)
      .attr("y", d => y(d.severe))
      .attr("width", barWidth)
      .attr("height", d => y(0) - y(d.severe))
      .attr("fill", COLORS.severe);
    groups.append("rect")
      .attr("x", d => x(d.year) - barWidth / 2)
      .attr("y", d => y(d.severe + d.moderate))
      .attr("width", barWidth)
      .attr("height", d => y(d.severe) - y(d.severe + d.moderate))
      .attr("fill", COLORS.moderate);

    setLegend("climax-rentLegend", [
      ["Severe: >50% of income", COLORS.severe],
      ["Moderate: 30–50%", COLORS.moderate],
    ]);
  }

  function draw(data) {
    drawAffordability(data);
    drawRentBurden(data);
  }

  fetch(DATA_URL)
    .then(response => {
      if (!response.ok) throw new Error(`Data request failed (${response.status})`);
      return response.json();
    })
    .then(data => {
      draw(data);
      const observer = new ResizeObserver(() => draw(data));
      observer.observe(document.querySelector(".pan-outlook"));
    })
    .catch(error => {
      console.error("Could not load Section 4 data:", error);
      ["climax-affordability", "climax-rent"].forEach(id => {
        d3.select(`#${id}`).attr("viewBox", "0 0 640 100")
          .append("text").attr("x", 12).attr("y", 50)
          .attr("fill", "var(--mut)").text("Unable to load the local Section 4 data file.");
      });
    });
})();
