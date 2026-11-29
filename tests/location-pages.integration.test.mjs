import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import StatePage from "../app/states/[state]/page";
import CountyPage from "../app/states/[state]/counties/[county]/page";

test("state route displays the decoded parameter and links to location search", async () => {
  const html = renderToStaticMarkup(await StatePage({ params: Promise.resolve({ state: "100% state" }) }));
  expect(html).toContain("100% state");
  expect(html).toContain("State-level station and alert summaries are not available yet.");
  expect(html).toContain('href="/dashboard"');
});

test("county route displays decoded parameters and links to location search", async () => {
  const html = renderToStaticMarkup(await CountyPage({
    params: Promise.resolve({ state: "mn", county: "100% county" }),
  }));
  expect(html).toContain("100% county");
  expect(html).toContain("County-level station and alert summaries are not available yet.");
  expect(html).toContain('href="/dashboard"');
});
