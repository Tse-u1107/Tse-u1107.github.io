(function () {
  const filterToggle = document.getElementById("industryFilterToggle");
  const filterPanel = document.getElementById("industryFilterPanel");
  filterToggle?.addEventListener("click", () => {
    const open = filterToggle.getAttribute("aria-expanded") !== "true";
    filterToggle.setAttribute("aria-expanded", String(open));
    filterPanel.hidden = !open;
  });

  const DATA_URL = "data/industry_dominance_49.json";
  const COLORS = ["#2f6fdb", "#d0457a", "#2a9d8f", "#8e5bd6", "#e07b1f", "#5f7087", "#4e9f3d", "#9a6b3a", "#b8860b", "#17a2b8", "#a34c4c", "#6b7280", "#2563eb", "#db2777", "#059669", "#7c3aed", "#ea580c", "#475569", "#65a30d", "#a16207", "#0891b2", "#be123c", "#4338ca", "#c026d3", "#0d9488", "#ca8a04", "#dc2626", "#0284c7", "#9333ea", "#16a34a", "#b45309", "#4f46e5", "#e11d48", "#0f766e", "#7e22ce", "#c2410c", "#1d4ed8", "#a21caf", "#15803d", "#92400e", "#0369a1", "#9f1239", "#5b21b6", "#b91c1c", "#047857", "#6d28d9", "#9a3412", "#1e40af", "#86198f"];
  const REST_COLOR = "var(--rest-color)";
  // Ken French's 49th industry is literally coded "Other", so the synthetic
  // "everything not shown" bucket needs a key that can never collide with it.
  const REST = "__rest__";
  // Margins for the full-width area chart.
  const M = { l: 56, r: 16, t: 12, b: 34 };
  const C = { l: 56, r: 16, t: 8, b: 20 };

  let industries = [], months = [], detail = 8, monthIndex = 0, rangeStart = 0, rangeEnd = 0;
  let pinnedMonth = null;
  const excludedIndustries = new Set();
  const $ = (id) => document.getElementById(id);

  const current = () => months[monthIndex] || { date: "199501", shares: {}, total: 0 };
  const monthLabel = (date) => date.slice(0, 4) + "-" + date.slice(4, 6);

  function topIndustries() {
    const sh = current().shares;
    return industries.slice().sort((a, b) => (sh[b.k] || 0) - (sh[a.k] || 0)).slice(0, detail);
  }

  function selected() {
    const top = topIndustries();
    return top.filter((s) => !excludedIndustries.has(s.k));
  }

  function activeCodes(allowed = null) {
    return new Set(Array.from(document.querySelectorAll("#secChips .chip.on"), (chip) => industries.find((s) => s.n === chip.title)?.k).filter((k) => k && (!allowed || allowed.has(k))));
  }

  function syncFilterOptions() {
    const top = topIndustries();
    const allowed = new Set(top.map((s) => s.k));
    document.querySelectorAll("#secChips .chip").forEach((chip) => {
      const industry = industries.find((s) => s.n === chip.title);
      chip.hidden = !industry || !allowed.has(industry.k);
      const on = !!industry && allowed.has(industry.k) && !excludedIndustries.has(industry.k);
      chip.classList.toggle("on", on);
      chip.classList.toggle("off", !on);
      chip.setAttribute("aria-pressed", String(on));
    });
  }

  window.toggleStockIndustry = (key) => {
    if (excludedIndustries.has(key)) excludedIndustries.delete(key);
    else excludedIndustries.add(key);
    const chip = Array.from(document.querySelectorAll("#secChips .chip")).find((b) => industries.find((s) => s.n === b.title)?.k === key);
    if (chip) {
      const on = !excludedIndustries.has(key);
      chip.classList.toggle("on", on);
      chip.classList.toggle("off", !on);
      chip.setAttribute("aria-pressed", String(on));
    }
    renderCharts();
  };
  window.resetStockIndustries = () => {
    excludedIndustries.clear();
    renderCharts();
  };

  function measure(svg, minH = 240) {
    const r = svg.node().getBoundingClientRect();
    return { W: Math.max(160, Math.round(r.width)), H: Math.max(minH, Math.round(r.height)) };
  }

  function showTip(e, html) {
    const tip = $("tip");
    if (!tip) return;
    tip.innerHTML = html;
    tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function hideTip() { if ($("tip")) $("tip").style.display = "none"; }

  const fmtT = (v) => "$" + (v >= 10 ? v.toFixed(1) : v.toFixed(2)) + "T";

  function drawBrush() {
    if (!months.length) return;
    const svg = d3.select("#stock-context");
    const box = svg.node().getBoundingClientRect();
    const W = Math.max(300, Math.round(box.width));
    const H = Math.max(60, Math.round(box.height));
    svg.attr("viewBox", "0 0 " + W + " " + H).selectAll("*").remove();
    const x = d3.scaleLinear([0, months.length - 1], [C.l, W - C.r]);
    const y = d3.scaleLinear([0, d3.max(months, (d) => d.total) / 1e6], [H - C.b, C.t]).nice();
    const area = d3.area()
      .x((d, i) => x(i))
      .y0(H - C.b)
      .y1((d) => y(d.total / 1e6));

    svg.append("path").datum(months).attr("d", area).attr("fill", "#5f8fb5").attr("opacity", 0.9);
    addEventStrips(svg, x, C.t, H - C.b, { onTop: true, toScale: (year) => d3.bisector((p) => +p.date.slice(0, 4) + (+p.date.slice(4, 6) - 1) / 12).left(months, year) });
    svg.append("g").attr("class", "axis").attr("transform", "translate(0," + (H - C.b) + ")")
      .call(d3.axisBottom(x).ticks(7).tickFormat((i) => monthLabel(months[Math.max(0, Math.min(months.length - 1, Math.round(i)))]?.date || "")));

    const brush = d3.brushX()
      .extent([[C.l, C.t], [W - C.r, H - C.b]])
      .on("brush end", (event) => {
        if (!event.sourceEvent || !event.selection) return;
        rangeStart = Math.max(0, Math.min(months.length - 2, Math.round(x.invert(event.selection[0]))));
        rangeEnd = Math.max(rangeStart + 1, Math.min(months.length - 1, Math.round(x.invert(event.selection[1]))));
        monthIndex = rangeEnd;
        renderCharts();
      });
    const group = svg.append("g").attr("class", "stock-brush").call(brush);
    group.selectAll(".selection").attr("fill", "var(--acc)").attr("fill-opacity", 0.2).attr("stroke", "var(--acc)");
    group.selectAll(".handle").attr("fill", "var(--acc)");
    group.call(brush.move, [x(rangeStart), x(rangeEnd)]);
  }

  function drawArea(top) {
    const svg = d3.select("#stock-areaChart");
    const { W, H } = measure(svg, 100);
    svg.attr("viewBox", "0 0 " + W + " " + H).selectAll("*").remove();

    const chosen = new Set(top.map((s) => s.k));
    const byKey = new Map(industries.map((s) => [s.k, s]));
    const active = activeCodes(new Set(top.map((s) => s.k)));

    // Values in trillions of USD (JSON totals are in millions).
    const rows = months.slice(rangeStart, rangeEnd + 1).map((point, offset) => {
      const sh = point.shares, tot = point.total / 1e6;
      const index = rangeStart + offset;
      const row = { date: point.date, index, total: tot };
      top.forEach((s) => { row[s.k] = ((sh[s.k] || 0) / 100) * tot; });
      row[REST] = (industries.reduce((sum, s) => sum + (chosen.has(s.k) ? 0 : sh[s.k] || 0), 0) / 100) * tot;
      return row;
    });
    const keys = [REST].concat(top.map((s) => s.k)); // first key = bottom of the stack

    const x = d3.scaleLinear([rangeStart, rangeEnd], [M.l, W - M.r]);
    const y = d3.scaleLinear([0, d3.max(rows, (d) => d.total)], [H - M.b, M.t]).nice();
    const stack = d3.stack().keys(keys)(rows);
    const monthTip = (point) => "<b>" + monthLabel(point.date) + " · Market capitalization</b>" +
      top.map((industry) => {
        const value = point[industry.k] || 0;
        return "<div><span style=\"color:" + industry.c + "\">●</span> " + industry.n + " · " + fmtT(value) + "</div>";
      }).join("") + "<div>Total: " + fmtT(point.total) + "</div>";

    svg.append("g").attr("class", "grid").attr("transform", "translate(" + M.l + ",0)")
      .call(d3.axisLeft(y).ticks(5).tickSize(-(W - M.l - M.r)).tickFormat((v) => "$" + v + "T"));
    svg.selectAll(".grid .domain").remove();
    svg.selectAll(".grid line").attr("stroke", "var(--line)");
    svg.append("g").attr("class", "axis").attr("transform", "translate(0," + (H - M.b) + ")")
      .call(d3.axisBottom(x).ticks(7).tickFormat((i) => monthLabel(months[Math.max(rangeStart, Math.min(rangeEnd, Math.round(i)))]?.date || "")));

    const area = d3.area().x((d) => x(d.data.index)).y0((d) => y(d[0])).y1((d) => y(d[1]));
    svg.selectAll(".stock-layer").data(stack).join("path").attr("class", "stock-layer").attr("d", area)
      .attr("fill", (d) => (d.key === REST ? REST_COLOR : byKey.get(d.key).c))
      .attr("opacity", (d) => (!active.size || active.has(d.key) ? 0.92 : 0.25))
      .style("cursor", (d) => (d.key === REST ? "default" : "pointer"))
      .on("mousemove", function (e, d) {
        const px = d3.pointer(e, svg.node())[0];
        const hoveredIndex = Math.max(rangeStart, Math.min(rangeEnd, Math.round(x.invert(px))));
        const point = rows[(pinnedMonth === null ? hoveredIndex : pinnedMonth) - rangeStart];
        const item = byKey.get(d.key);
        const value = point[d.key] || 0;
        showTip(e, "<b>" + (item ? item.n : "All other industries") + "</b> · " + monthLabel(point.date) +
          "<br>" + fmtT(value) + " · " + ((value / point.total) * 100).toFixed(1) + "% of US equity market" +
          "<br>Total: " + fmtT(point.total) + (item && item.subs.length
            ? "<div class=\"tip-subs\">" + item.subs.slice(0, 8).map((s) => "· " + s).join("<br>") + (item.subs.length > 8 ? "<br>· +" + (item.subs.length - 8) + " more" : "") + "</div>"
            : ""));
      })
      .on("mouseleave", hideTip);
    addEventStrips(svg, x, M.t, H - M.b, { onTop: true, toScale: (year) => d3.bisector((p) => +p.date.slice(0, 4) + (+p.date.slice(4, 6) - 1) / 12).left(months, year) });

    const crosshair = svg.append("line")
      .attr("y1", M.t).attr("y2", H - M.b)
      .attr("stroke", "var(--crosshair)").attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "3 3").attr("pointer-events", "none")
      .attr("opacity", pinnedMonth === null ? 0 : 1);
    if (pinnedMonth !== null) {
      const pinnedX = x(Math.max(rangeStart, Math.min(rangeEnd, pinnedMonth)));
      crosshair.attr("x1", pinnedX).attr("x2", pinnedX);
    }
    const updateMonth = (i) => {
      monthIndex = i;
      syncFilterOptions();
      drawTree(selected());
    };
    svg.on("mousemove.crosshair", (e) => {
      if (pinnedMonth !== null) return;
      const px = d3.pointer(e, svg.node())[0];
      const i = Math.max(rangeStart, Math.min(rangeEnd, Math.round(x.invert(px))));
      const xPos = x(i);
      crosshair.attr("x1", xPos).attr("x2", xPos).attr("opacity", 1);
      if (!e.target.closest?.(".stock-layer")) showTip(e, monthTip(rows[i - rangeStart]));
      if (i !== monthIndex) updateMonth(i);
    }).on("click.pin", (e) => {
      if (pinnedMonth !== null) {
        pinnedMonth = null;
        crosshair.attr("opacity", 0);
        hideTip();
        updateMonth(rangeEnd);
        return;
      }
      const px = d3.pointer(e, svg.node())[0];
      pinnedMonth = Math.max(rangeStart, Math.min(rangeEnd, Math.round(x.invert(px))));
      const xPos = x(pinnedMonth);
      crosshair.attr("x1", xPos).attr("x2", xPos).attr("opacity", 1);
      showTip(e, monthTip(rows[pinnedMonth - rangeStart]));
      updateMonth(pinnedMonth);
    }).on("mouseleave.crosshair", () => {
      if (pinnedMonth === null) {
        crosshair.attr("opacity", 0);
        hideTip();
        updateMonth(rangeEnd);
      }
    });
  }

  function drawTree(top) {
    const point = current(), sh = point.shares, total = point.total, trillions = total / 1e6;
    const svg = d3.select("#stock-treeMap");
    const { W, H } = measure(svg, 100);
    svg.attr("viewBox", "0 0 " + W + " " + H).selectAll("*").remove();

    const chosen = new Set(top.map((s) => s.k));
    const restOf = (src) => industries.reduce((sum, s) => sum + (chosen.has(s.k) ? 0 : src[s.k] || 0), 0);
    const other = restOf(sh);
    const nodes = top.map((s) => ({ s: s, v: sh[s.k] || 0 }));
    if (other > 0) nodes.push({ s: { k: REST, n: "All other industries", s: "Rest", c: REST_COLOR, subs: [], rest: true }, v: other });
    $("stockNote").textContent = monthLabel(point.date) + " · total ≈ $" + trillions.toFixed(1) + "T · " + top.length + " industries in detail + rest";

    const root = d3.hierarchy({ children: nodes }).sum((d) => d.v || 0).sort((a, b) => (a.data.s.rest ? 1 : 0) - (b.data.s.rest ? 1 : 0) || b.value - a.value);
    // The treemap is a compact overlay, so use its full SVG dimensions.
    d3.treemap().size([W, H]).paddingInner(2).round(true)(root);

    const active = activeCodes(new Set(top.map((s) => s.k)));
    const g = svg.selectAll("g.stock-cell").data(root.leaves()).join("g")
      .attr("class", "stock-cell")
      .attr("transform", (d) => "translate(" + d.x0 + "," + d.y0 + ")")
      .on("mouseleave", hideTip).on("mousemove", (e, d) => {
        const s = d.data.s;
        const p = s.rest ? other : sh[s.k] || 0;
        const subs = s.subs.length ? "<div class=\"tip-subs\">" + s.subs.slice(0, 8).map((v) => "· " + v).join("<br>") + "</div>" : "";
        showTip(e, "<b>" + s.n + "</b> <span class=\"tip-code\">(" + s.s + ")</span><br>" + monthLabel(point.date) + " · $" + ((p * trillions) / 100).toFixed(2) + "T · " + p.toFixed(1) + "% of US equity market" + subs);
      });
    g.append("rect").attr("width", (d) => d.x1 - d.x0).attr("height", (d) => d.y1 - d.y0).attr("rx", 2).attr("fill", (d) => d.data.s.c)
      .attr("opacity", (d) => (!active.size || active.has(d.data.s.k) ? 1 : 0.22))
      .attr("stroke", (d) => (active.has(d.data.s.k) ? "var(--ink)" : "none")).attr("stroke-width", 3);
    g.filter((d) => d.x1 - d.x0 > 52 && d.y1 - d.y0 > 28).each(function (d) {
      const t = d3.select(this), big = d.x1 - d.x0 > 120 && d.y1 - d.y0 > 70;
      const pct = d.data.s.rest ? other : sh[d.data.s.k] || 0;
      const op = !active.size || active.has(d.data.s.k) ? 1 : 0.5;
      t.append("text").attr("x", 6).attr("y", big ? 22 : 16).attr("fill", "#fff").attr("font-size", big ? 15 : 11).attr("font-weight", 600).attr("opacity", op).text(d.data.s.s);
      if (d.y1 - d.y0 > 36) t.append("text").attr("x", 6).attr("y", big ? 42 : 30).attr("fill", "#fff").attr("font-size", big ? 18 : 11).attr("font-weight", big ? 700 : 400).attr("opacity", op).text(pct.toFixed(1) + "%");
    });
    const handles = [[0,0,"nwse-resize","nw"],[W/2,0,"ns-resize","n"],[W,0,"nesw-resize","ne"],[W,H/2,"ew-resize","e"],[W,H,"nwse-resize","se"],[W/2,H,"ns-resize","s"],[0,H,"nesw-resize","sw"],[0,H/2,"ew-resize","w"]];
    const frame = svg.node(), styles = getComputedStyle(frame);
    const drag = d3.drag().on("start", (event) => {
      event.sourceEvent.stopPropagation();
      const box = frame.getBoundingClientRect();
      event.subject.start = {
        x: event.sourceEvent.clientX, y: event.sourceEvent.clientY,
        width: box.width, height: box.height,
        left: parseFloat(styles.left), top: parseFloat(styles.top)
      };
    }).on("drag", (event, handle) => {
      const start = event.subject.start;
      const west = handle[3].includes("w"), north = handle[3].includes("n");
      const dx = event.sourceEvent.clientX - start.x, dy = event.sourceEvent.clientY - start.y;
      const width = Math.max(160, start.width + (west ? -dx : dx));
      const height = Math.max(100, start.height + (north ? -dy : dy));
      frame.style.width = width + "px"; frame.style.height = height + "px";
      frame.style.left = (start.left + (west ? start.width - width : 0)) + "px";
      frame.style.top = (start.top + (north ? start.height - height : 0)) + "px";
    }).on("end", () => drawTree(selected()));
    svg.append("g").attr("class", "treemap-handles").selectAll("circle").data(handles).join("circle")
      .attr("cx", (d) => d[0]).attr("cy", (d) => d[1]).attr("r", 5)
      .style("cursor", (d) => d[2]).call(drag);
  }

  function renderCharts() { if (!industries.length) return; syncFilterOptions(); const top = selected(); drawArea(top); drawTree(top); }
  function render() { if (!industries.length) return; drawBrush(); renderCharts(); }

  $("stockDetail").addEventListener("input", (e) => {
    detail = +e.target.value;
    $("stockDetailValue").textContent = detail;
    render();
  });
  // Re-measure when the container changes size so both SVGs stay 1:1 with their pixels.
  const host = document.querySelector(".stock-hcollate");
  if (host && window.ResizeObserver) {
    let raf = 0;
    new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }).observe(host);
  }
  const chips = $("secChips");
  if (chips && window.MutationObserver) {
    new MutationObserver(() => requestAnimationFrame(render)).observe(chips, { childList: true, subtree: true });
  }
  const treeMap = $("stock-treeMap");
  document.addEventListener("pointerdown", (event) => {
    treeMap.classList.toggle("handles-hidden", !treeMap.contains(event.target));
  });

  fetch(DATA_URL).then((r) => {
    if (!r.ok) throw new Error("Failed to load industry dominance data");
    return r.json();
  }).then((payload) => {
    industries = (payload.industries || []).map((s, i) => Object.assign({}, s, { c: COLORS[i % COLORS.length] }));
    months = Object.entries(payload.months || {}).map(([date, row]) => ({ date, shares: row.shares, total: row.total })).sort((a, b) => a.date.localeCompare(b.date));
    if (months.length) {
      monthIndex = months.length - 1;
      rangeStart = 0;
      rangeEnd = months.length - 1;
    }
    render();
  }).catch((err) => { console.error(err); $("stockNote").textContent = "Could not load visualization data."; });
})();
