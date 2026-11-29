import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import TrendChart from "../components/TrendChart";

const start = "2026-11-26T20:00:00Z";
const end = "2026-11-26T21:00:00Z";
const series = {
  label: "Gauge height",
  unit: "ft",
  observations: [{ timestamp: start, value: 8 }, { timestamp: end, value: 9 }],
};

test("plots timestamps across a nonzero time range", () => {
  const html = renderToStaticMarkup(createElement(TrendChart, { series, start, end }));
  expect(html).toContain('d="M65,210 L685,50 "');
  expect(html).toContain('cx="65"');
  expect(html).toContain('cx="685"');
});

test("centers observations when the time range has zero duration", () => {
  const coincident = { ...series, observations: [{ timestamp: start, value: 8 }] };
  const html = renderToStaticMarkup(createElement(TrendChart, { series: coincident, start, end: start }));
  expect(html).toContain('d="M375,210 "');
  expect(html).toContain('cx="375"');
  expect(html).not.toMatch(/NaN|Infinity/);
});
