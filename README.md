This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Requires Node.js 22.12+ (or Node.js 24+) for the application and Vitest.

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## WaterWatch data integrations

- Search `/dashboard?q=Minneapolis%2C%20MN` or `/dashboard?q=55401`.
  City/ZIP lookup uses Esri World Geocoding, restricted to the USA. Add a state
  to disambiguate city names. Browser location access requires HTTPS or localhost.
- `/api/conditions?q=55401` or `/api/conditions?lat=44.98&lon=-93.27`
  returns up to 50 nearest reporting stream gauges within 25 miles and active
  flood-related NWS alerts for the searched point. Distances are straight-line miles.
  Dashboard station cards show 3 per page with Previous/Next controls. The map
  retains all returned stations and highlights the current page. A new search
  starts at page 1.
- `/station/05330000` displays actual USGS metadata, latest readings, and
  selectable 24-hour / 7-day charts. `/api/stations/05330000?hours=24` supports
  `hours=24` or `hours=168`.
- USGS uses the modern OGC API collections `monitoring-locations`,
  `latest-continuous`, and `continuous`. Parameter `00065` is gauge height;
  `00060` is streamflow. Only instantaneous statistic `00011` is used.
  Units, per-parameter timestamps, qualifiers, and approval status are retained.
  Charts follow the selected time series and paginate through the full period.
- NWS uses `https://api.weather.gov/alerts/active?point=latitude,longitude`.
  An unavailable provider is shown as an error, never as "no alerts" or zero flow.
  Gauge height alone does not establish flood stage. Readings older than two
  hours are flagged; check official warnings and local emergency guidance.
- Requests run server-side, have a 20-second per-request timeout, and bypass
  caching. Use Refresh to check dashboard observations and alerts again.
- These USGS and NWS endpoints do **not** require an API key.
  The existing `WEATHER_API_KEY` in `.env.local` is unused by these integrations.
  Never prefix private API keys with `NEXT_PUBLIC_`.
- State and county summary pages are not yet available; their routes link to
  the dashboard for location-based searches.

Run `npm test` for all Vitest tests, or `npm run test:unit` and
`npm run test:integration` separately. Integration tests exercise API handlers
and provider logic with mocked external responses; they do not call live services.
GitHub Actions runs both suites, `npm run lint`, and `npm run build` on pushes
and pull requests using Node.js 24.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
