# Live Radio

Listen to thousands of live radio stations from around the world in the browser. Built with Next.js, deployable to Vercel, installable as a phone app (PWA).

Station data comes from the free, community-run [Radio Browser](https://www.radio-browser.info) directory.

## Features

- Search by station name, filter by country and genre, sort by top rated or most played
- Favorites and recently played (saved on the device)
- Player bar with play/pause, next/previous and volume
- Lock-screen and headphone controls (Media Session)
- Plays MP3/AAC streams natively and HLS (`.m3u8`) streams through hls.js
- Installable: "Add to Home screen" on Android/iOS; the app opens offline (radio itself still needs a connection)

## Requirements

Playback needs an internet connection: Wi-Fi **or mobile data**. A web app cannot use a phone's FM tuner.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

## Deploy to Vercel

```bash
npm i -g vercel
vercel             # preview deploy
vercel --prod      # production
```

Or push to GitHub and import the repo at vercel.com/new. No environment variables are needed.
`vercel.json` pins functions to the Mumbai region (`bom1`); change or remove it to suit your listeners.

Optional environment variables:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public address used in canonical links, the sitemap and share cards (default `https://cloudradio.vercel.app`). Set it if you move to your own domain. |
| `GOOGLE_SITE_VERIFICATION` | The code from Google Search Console's "HTML tag" verification method. |
| `BING_SITE_VERIFICATION` | The code from Bing Webmaster Tools' meta tag verification. |

## Search engines

- Landing pages for every country (`/radio/india`), genre (`/genre/jazz`) and both (`/radio/india/bollywood`), with their own title, description and heading, and the stations rendered on the server.
- The address bar follows the filters, so any view can be shared or bookmarked.
- `sitemap.xml` lists the home page, the genre and country pages and the most-played stations; `robots.txt` points to it.
- Structured data: website search box, breadcrumbs, station lists and `RadioStation` for station pages.
- Preview images for the home, country, genre and station pages.

## How it works

- `app/api/stations`, `app/api/countries`: server routes that query Radio Browser (with mirror fallback) and cache results at Vercel's edge.
- Only **HTTPS** streams are listed: browsers block `http://` audio on an HTTPS site.
- The browser plays each stream directly from the broadcaster. Audio never goes through Vercel, so serverless time limits and bandwidth costs don't apply.
- `app/api/click/[uuid]`: reports plays back to Radio Browser, as its API asks clients to.
