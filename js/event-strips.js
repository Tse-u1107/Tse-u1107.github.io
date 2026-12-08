(() => {
  const dateFromYear = (year) => {
    const whole = Math.floor(year);
    return new Date(Date.UTC(whole, Math.round((year - whole) * 12), 1));
  };

  window.addEventStrips = function (svg, x, top, bottom, options = {}) {
    const events = window.CURATED_EVENTS || [];
    const domain = x.domain().map((d) => +d);
    const lo = Math.min(...domain), hi = Math.max(...domain);
    const range = x.range();
    const left = Math.min(...range), right = Math.max(...range);
    const valueAt = (year) => options.toScale ? options.toScale(year) : options.timeScale ? dateFromYear(year) : year;
    const visible = events.filter((event) => +valueAt(event.eventStart) < hi && +valueAt(event.eventEnd) > lo);
    const layer = (options.onTop ? svg.append("g") : svg.insert("g", ":first-child"))
      .attr("class", "event-strips").attr("aria-label", "Curated economic event periods");
    visible.forEach((event) => {
      const start = valueAt(event.eventStart);
      const end = valueAt(event.eventEnd);
      const x0 = Math.max(left, Math.min(right, x(start)));
      const x1 = Math.max(left, Math.min(right, x(end)));
      if (x1 <= x0) return;
      layer.append("rect").attr("class", "event-strip")
        .attr("x", x0).attr("y", top).attr("width", x1 - x0).attr("height", bottom - top)
        .attr("fill", "var(--event-fill)").attr("stroke", "var(--event-edge)")
        .attr("stroke-width", 0.6).attr("pointer-events", "none")
        .append("title").text(`${event.n} (${event.d})`);
    });
  };
})();
