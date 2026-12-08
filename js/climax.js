(() => {
  const DATA_URL = "data/standard-of-living/processed/climax.json";
  const COLORS = {
    home: "#277da1",
    income: "#55915a",
    gap: "#cf6534",
    severe: "#173a63",
    moderate: "#78a9c7",
    food: "#b84a35",
    veryLowFood: "#713c5c",
    legacyFood: "#7b8794",
    spm: "#7955a3",
    mortality: "#bd493b",
    uninsured: "#247c78",
    uninsuredCount: "#7c9d39",
    dpi: "#277da1",
    wages: "#cf6534",
    debt: "#7955a3",
    tuition: "#b84a35",
    cpi: "#64748b",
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
    addEventStrips(svg, x, margin.top, height - margin.bottom);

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
    addEventStrips(svg, x, margin.top, height - margin.bottom);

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

  function drawFoodSecurity(data) {
    const node = document.getElementById("climax-food");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 16, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.foodSecurity;
    const byYear = new Map(rows.map(row => [row.year, row]));
    const x = d3.scaleLinear().domain([1995, 2024]).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 18]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = d3.range(0, 19, 3);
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
      .call(d3.axisBottom(x).tickValues([1995, 2000, 2005, 2010, 2015, 2020, 2024]).tickFormat(d3.format("d")));
    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => `${d}%`));

    const breakX = x(2000.5);
    svg.append("line")
      .attr("x1", breakX).attr("x2", breakX)
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "2 3").attr("opacity", 0.8);
    svg.append("text")
      .attr("class", "climax-break-label")
      .attr("x", breakX).attr("y", margin.top + 10)
      .attr("text-anchor", "middle")
      .text("Series break");

    const series = [
      {
        key: "legacyAdjustedFoodInsecurityPct",
        rows: rows.filter(row => row.legacyAdjustedFoodInsecurityPct != null),
        color: COLORS.legacyFood,
        dash: "5 4",
      },
      {
        key: "foodInsecurityPct",
        rows: rows.filter(row => row.foodInsecurityPct != null),
        color: COLORS.food,
      },
      {
        key: "veryLowFoodSecurityPct",
        rows: rows.filter(row => row.veryLowFoodSecurityPct != null),
        color: COLORS.veryLowFood,
      },
    ];
    const line = d3.line()
      .x(d => x(d.year))
      .y(d => y(d.value));
    series.forEach(item => {
      const points = item.rows.map(row => ({ year: row.year, value: row[item.key] }));
      svg.append("path")
        .datum(points)
        .attr("fill", "none")
        .attr("stroke", item.color)
        .attr("stroke-width", item.key === "foodInsecurityPct" ? 2.7 : 2.1)
        .attr("stroke-dasharray", item.dash || null)
        .attr("d", line);
      const last = points[points.length - 1];
      svg.append("circle")
        .attr("cx", x(last.year)).attr("cy", y(last.value)).attr("r", 3.1)
        .attr("fill", item.color);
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
        const year = Math.max(1995, Math.min(2024, Math.round(x.invert(px))));
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        const content = row.legacyAdjustedFoodInsecurityPct != null
          ? `<span style="color:${COLORS.legacyFood}">●</span> Adjusted legacy estimate: ${row.legacyAdjustedFoodInsecurityPct.toFixed(1)}%`
          : `<span style="color:${COLORS.food}">●</span> Food insecurity: ${row.foodInsecurityPct.toFixed(1)}%` +
            `<br><span style="color:${COLORS.veryLowFood}">●</span> Very low food security: ${row.veryLowFoodSecurityPct.toFixed(1)}%`;
        showTip(event, `<b>${year}</b><br>${content}`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });

    setLegend("climax-foodLegend", [
      ["Food insecurity", COLORS.food],
      ["Very low food security", COLORS.veryLowFood],
      ["Approx. adjusted legacy estimate, 1995–2000", COLORS.legacyFood],
    ]);
  }

  function drawSupplementalPoverty(data) {
    const node = document.getElementById("climax-spm");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 16, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.supplementalPovertyMeasure;
    const byYear = new Map(rows.map(row => [row.year, row]));
    const x = d3.scaleLinear().domain(d3.extent(rows, row => row.year)).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 20]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [0, 5, 10, 15, 20];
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
      .call(d3.axisBottom(x).tickValues([2009, 2012, 2015, 2018, 2021, 2025]).tickFormat(d3.format("d")));
    svg.append("g")
      .attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => `${d}%`));

    const pandemicLowX = x(2021);
    svg.append("line")
      .attr("x1", pandemicLowX).attr("x2", pandemicLowX)
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "2 3").attr("opacity", 0.75);
    svg.append("text")
      .attr("class", "climax-break-label")
      .attr("x", pandemicLowX).attr("y", margin.top + 10)
      .attr("text-anchor", "middle")
      .text("2021 low");

    const line = d3.line()
      .x(row => x(row.year))
      .y(row => y(row.povertyRatePct));
    svg.append("path")
      .datum(rows)
      .attr("fill", "none")
      .attr("stroke", COLORS.spm)
      .attr("stroke-width", 2.8)
      .attr("d", line);
    svg.selectAll("circle.spm-point")
      .data(rows)
      .join("circle")
      .attr("class", "spm-point")
      .attr("cx", row => x(row.year))
      .attr("cy", row => y(row.povertyRatePct))
      .attr("r", row => row.year === 2021 || row.year === 2025 ? 3.2 : 1.9)
      .attr("fill", COLORS.spm);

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
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br><span style="color:${COLORS.spm}">●</span> SPM rate: ${row.povertyRatePct.toFixed(1)}%`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });

    setLegend("climax-spmLegend", [["Supplemental Poverty Measure", COLORS.spm]]);
  }

  function drawPreventableMortality(data) {
    const node = document.getElementById("climax-preventable");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 18, bottom: 36, left: 52 };
    const plotRight = width - margin.right;
    const rows = data.preventableMortality;
    const x = d3.scaleLinear().domain(d3.extent(rows, row => row.year)).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 300]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [0, 50, 100, 150, 200, 250, 300];
    svg.append("g").attr("class", "climax-gridlines").selectAll("line")
      .data(yTicks).join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([2010, 2013, 2016, 2019, 2021, 2023]).tickFormat(d3.format("d")));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks));

    const line = d3.line().x(row => x(row.year)).y(row => y(row.ratePer100000));
    svg.append("path").datum(rows).attr("fill", "none")
      .attr("stroke", COLORS.mortality).attr("stroke-width", 2.8).attr("d", line);
    svg.selectAll("circle.mortality-point").data(rows).join("circle")
      .attr("class", "mortality-point")
      .attr("cx", row => x(row.year)).attr("cy", row => y(row.ratePer100000))
      .attr("r", row => row.year === 2021 || row.year === 2023 ? 3.2 : 2)
      .attr("fill", COLORS.mortality);

    const peak = rows.find(row => row.year === 2021);
    svg.append("text").attr("class", "climax-break-label")
      .attr("x", x(peak.year) + 5).attr("y", y(peak.ratePer100000) - 8)
      .text("2021 peak");

    const byYear = new Map(rows.map(row => [row.year, row]));
    const crosshair = svg.append("line").attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3").attr("opacity", 0);
    svg.append("rect").attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left).attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const year = Math.max(rows[0].year, Math.min(rows.at(-1).year, Math.round(x.invert(px))));
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br><span style="color:${COLORS.mortality}">●</span> Preventable mortality: ${row.ratePer100000.toFixed(0)} per 100,000`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
    setLegend("climax-preventableLegend", [["Preventable deaths per 100,000", COLORS.mortality]]);
  }

  function drawUninsured(data) {
    const node = document.getElementById("climax-uninsured");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 18, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.uninsured;
    const x = d3.scaleLinear().domain(d3.extent(rows, row => row.year)).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 20]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [0, 5, 10, 15, 20];
    svg.append("g").attr("class", "climax-gridlines").selectAll("line")
      .data(yTicks).join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([1995, 2000, 2005, 2010, 2015, 2019, 2025]).tickFormat(d3.format("d")));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => `${d}%`));

    const redesignX = x(2019);
    svg.append("line").attr("x1", redesignX).attr("x2", redesignX)
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "2 3").attr("opacity", 0.8);
    svg.append("text").attr("class", "climax-break-label")
      .attr("x", redesignX).attr("y", margin.top + 10).attr("text-anchor", "middle")
      .text("NHIS redesign");

    const line = d3.line().x(row => x(row.year)).y(row => y(row.ratePct));
    svg.append("path").datum(rows).attr("fill", "none")
      .attr("stroke", COLORS.uninsured).attr("stroke-width", 2.8).attr("d", line);
    svg.selectAll("circle.uninsured-point").data(rows).join("circle")
      .attr("class", "uninsured-point")
      .attr("cx", row => x(row.year)).attr("cy", row => y(row.ratePct))
      .attr("r", row => row.year === 1995 || row.year === 2025 ? 3.2 : 1.6)
      .attr("fill", COLORS.uninsured);

    const byYear = new Map(rows.map(row => [row.year, row]));
    const crosshair = svg.append("line").attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3").attr("opacity", 0);
    svg.append("rect").attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left).attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const year = Math.max(rows[0].year, Math.min(rows.at(-1).year, Math.round(x.invert(px))));
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br><span style="color:${COLORS.uninsured}">●</span> Uninsured rate: ${row.ratePct.toFixed(1)}%<br><span style="color:${COLORS.uninsuredCount}">●</span> Uninsured population: ${row.populationMillions.toFixed(1)}M`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
    setLegend("climax-uninsuredLegend", [["Uninsured rate, under 65", COLORS.uninsured]]);
  }

  function drawFinancialPressure(data) {
    const node = document.getElementById("climax-financial");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 18, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.financialPressure;
    const x = d3.scaleLinear().domain(d3.extent(rows, row => row.year)).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 200]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [0, 50, 100, 150, 200];
    svg.append("g").attr("class", "climax-gridlines").selectAll("line")
      .data(yTicks).join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([1995, 2000, 2005, 2010, 2015, 2020, 2024]).tickFormat(d3.format("d")));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks));

    const series = [
      { key: "realDpiIndex", label: "Real disposable income per capita", color: COLORS.dpi },
      { key: "realWeeklyWageIndex", label: "Median real weekly earnings", color: COLORS.wages },
    ];
    const line = d3.line().x(row => x(row.year)).y(row => y(row.value));
    for (const item of series) {
      const points = rows.map(row => ({ year: row.year, value: row[item.key] }));
      svg.append("path").datum(points).attr("fill", "none")
        .attr("stroke", item.color).attr("stroke-width", 2.8).attr("d", line);
      const last = points.at(-1);
      svg.append("circle").attr("cx", x(last.year)).attr("cy", y(last.value))
        .attr("r", 3.2).attr("fill", item.color);
    }

    const byYear = new Map(rows.map(row => [row.year, row]));
    const crosshair = svg.append("line").attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3").attr("opacity", 0);
    svg.append("rect").attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left).attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const year = Math.max(rows[0].year, Math.min(rows.at(-1).year, Math.round(x.invert(px))));
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br><span style="color:${COLORS.dpi}">●</span> Real DPI per capita: $${Math.round(row.realDpiPerCapita).toLocaleString()} (index ${row.realDpiIndex.toFixed(1)})<br><span style="color:${COLORS.wages}">●</span> Median real weekly earnings: $${row.medianRealWeeklyEarnings.toFixed(0)} (index ${row.realWeeklyWageIndex.toFixed(1)})`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
    setLegend("climax-financialLegend", series.map(item => [item.label, item.color]));
  }

  function drawDebtService(data) {
    const node = document.getElementById("climax-debt");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 18, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.householdDebtService;
    const x = d3.scaleLinear().domain([2005, 2026.5]).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([0, 18]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [0, 3, 6, 9, 12, 15, 18];
    svg.append("g").attr("class", "climax-gridlines").selectAll("line")
      .data(yTicks).join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([2005, 2010, 2015, 2020, 2024, 2026]).tickFormat(d3.format("d")));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks).tickFormat(d => `${d}%`));

    const methodX = x(2024.25);
    svg.append("line").attr("x1", methodX).attr("x2", methodX)
      .attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--mut)").attr("stroke-dasharray", "2 3").attr("opacity", 0.8);
    svg.append("text").attr("class", "climax-break-label")
      .attr("x", methodX).attr("y", margin.top + 10).attr("text-anchor", "middle")
      .text("New method");

    const points = rows.map(row => ({ ...row, decimalYear: row.year + (row.quarter - 1) / 4 }));
    const line = d3.line().x(row => x(row.decimalYear)).y(row => y(row.ratePct));
    svg.append("path").datum(points).attr("fill", "none")
      .attr("stroke", COLORS.debt).attr("stroke-width", 2.7).attr("d", line);
    const crosshair = svg.append("line").attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3").attr("opacity", 0);
    svg.append("rect").attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left).attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const target = x.invert(px);
        const row = points.reduce((best, candidate) => Math.abs(candidate.decimalYear - target) < Math.abs(best.decimalYear - target) ? candidate : best, points[0]);
        crosshair.attr("x1", x(row.decimalYear)).attr("x2", x(row.decimalYear)).attr("opacity", 0.55);
        showTip(event, `<b>${row.year} Q${row.quarter}</b><br><span style="color:${COLORS.debt}">●</span> Household debt service: ${row.ratePct.toFixed(1)}% of disposable income`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
    setLegend("climax-debtLegend", [["Debt payments / disposable income", COLORS.debt]]);
  }

  function drawEducationPrices(data) {
    const node = document.getElementById("climax-education");
    const width = Math.max(280, node.getBoundingClientRect().width || 640);
    const height = 330;
    const margin = { top: 14, right: 18, bottom: 36, left: 48 };
    const plotRight = width - margin.right;
    const rows = data.educationPrices;
    const x = d3.scaleLinear().domain(d3.extent(rows, row => row.year)).range([margin.left, plotRight]);
    const y = d3.scaleLinear().domain([80, 400]).range([height - margin.bottom, margin.top]);
    const svg = d3.select(node).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    addEventStrips(svg, x, margin.top, height - margin.bottom);

    const yTicks = [100, 150, 200, 250, 300, 350, 400];
    svg.append("g").attr("class", "climax-gridlines").selectAll("line")
      .data(yTicks).join("line")
      .attr("x1", margin.left).attr("x2", plotRight)
      .attr("y1", d => y(d)).attr("y2", d => y(d));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([1995, 2000, 2005, 2010, 2015, 2020, 2025]).tickFormat(d3.format("d")));
    svg.append("g").attr("class", "climax-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickValues(yTicks));

    const series = [
      { key: "collegeTuitionIndex", label: "College tuition and fees CPI", color: COLORS.tuition },
      { key: "allItemsCpiIndex", label: "All-items CPI", color: COLORS.cpi },
    ];
    const line = d3.line().x(row => x(row.year)).y(row => y(row.value));
    for (const item of series) {
      const points = rows.map(row => ({ year: row.year, value: row[item.key] }));
      svg.append("path").datum(points).attr("fill", "none")
        .attr("stroke", item.color).attr("stroke-width", 2.8).attr("d", line);
      const last = points.at(-1);
      svg.append("circle").attr("cx", x(last.year)).attr("cy", y(last.value))
        .attr("r", 3.2).attr("fill", item.color);
    }
    const byYear = new Map(rows.map(row => [row.year, row]));
    const crosshair = svg.append("line").attr("y1", margin.top).attr("y2", height - margin.bottom)
      .attr("stroke", "var(--ink)").attr("stroke-dasharray", "3 3").attr("opacity", 0);
    svg.append("rect").attr("x", margin.left).attr("y", margin.top)
      .attr("width", plotRight - margin.left).attr("height", height - margin.top - margin.bottom)
      .attr("fill", "transparent")
      .on("mousemove", event => {
        const [px] = d3.pointer(event);
        const year = Math.max(rows[0].year, Math.min(rows.at(-1).year, Math.round(x.invert(px))));
        const row = byYear.get(year);
        crosshair.attr("x1", x(year)).attr("x2", x(year)).attr("opacity", 0.55);
        showTip(event, `<b>${year}</b><br><span style="color:${COLORS.tuition}">●</span> Tuition CPI: ${row.collegeTuitionIndex.toFixed(1)}<br><span style="color:${COLORS.cpi}">●</span> All-items CPI: ${row.allItemsCpiIndex.toFixed(1)}<br>Tuition relative to CPI: ${row.tuitionRelativeToCpiIndex.toFixed(1)}`);
      })
      .on("mouseleave", () => { crosshair.attr("opacity", 0); hideTip(); });
    setLegend("climax-educationLegend", series.map(item => [item.label, item.color]));
  }

  function draw(data) {
    drawAffordability(data);
    drawRentBurden(data);
    drawFoodSecurity(data);
    drawSupplementalPoverty(data);
    drawPreventableMortality(data);
    drawUninsured(data);
    drawFinancialPressure(data);
    drawDebtService(data);
    drawEducationPrices(data);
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
      ["climax-affordability", "climax-rent", "climax-food", "climax-spm", "climax-preventable", "climax-uninsured", "climax-financial", "climax-debt", "climax-education"].forEach(id => {
        d3.select(`#${id}`).attr("viewBox", "0 0 640 100")
          .append("text").attr("x", 12).attr("y", 50)
          .attr("fill", "var(--mut)").text("Unable to load the local Section 4 data file.");
      });
    });
})();
