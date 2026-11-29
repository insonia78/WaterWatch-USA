import assert from "node:assert/strict";
import { test } from "vitest";
import { stationPage } from "./station-pagination.ts";

const stations = Array.from({ length: 23 }, (_, index) => ({ id: String(index) }));

test("station pages contain 3 items in the original distance order without overlap", () => {
  const first = stationPage(stations, 1);
  const second = stationPage(stations, 2);
  assert.equal(first.stations.length, 3);
  assert.equal(second.stations.length, 3);
  assert.deepEqual([...first.stations, ...second.stations], stations.slice(0, 6));
  assert.equal(first.first, 1);
  assert.equal(first.last, 3);
  assert.equal(second.first, 4);
  assert.equal(second.last, 6);
});

test("the final station page reports the remaining items and correct total", () => {
  const last = stationPage(stations, 8);
  assert.deepEqual(last.stations, stations.slice(21));
  assert.equal(last.pageCount, 8);
  assert.equal(last.first, 22);
  assert.equal(last.last, 23);
  assert.equal(last.total, 23);
  assert.equal(stationPage(stations.slice(0, 6), 2).pageCount, 2);
});

test("station pages clamp when results shrink and handle an empty result", () => {
  const smaller = stationPage(stations.slice(0, 2), 3);
  assert.equal(smaller.page, 1);
  assert.equal(smaller.stations.length, 2);
  const empty = stationPage([], 2);
  assert.equal(empty.page, 1);
  assert.equal(empty.first, 0);
  assert.equal(empty.last, 0);
  assert.deepEqual(empty.stations, []);
});
