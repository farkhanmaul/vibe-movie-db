# Movie DB (`movie.farkhanmaul.id`)

High-performance, ad-free Movie & TV discovery web app rewritten in **Astro 7** and deployed on **Cloudflare Pages** with an edge-cached server-side TMDB API proxy.

## Architecture Highlights

- **Zero-framework Astro 7 frontend:** Pre-rendered Home, Movies, TV Shows, Top Rated, and Genres pages with near-zero JavaScript budget (< 25 KB total uncompressed JS).
- **Server-side TMDB Edge Proxy (`functions/api/tmdb/[[path]].js`):** Keeps `TMDB_READ_TOKEN` 100% encrypted server-side (never exposed to browser JS), enforces an endpoint allowlist, and caches responses on Cloudflare Edge.
- **Dynamic Edge SEO & Open Graph (`functions/_middleware.js`):** Uses Cloudflare `HTMLRewriter` to inject live `<title>`, `<meta description>`, `og:image`, canonical URL, JSON-LD structured data, and initial payload on `/movie/:id`, `/tv/:id`, `/person/:id`, `/genre/:id`, `/collection/:id`, and `/company/:id`.
- **Strict Security Headers (`public/_headers`):** Zero `'unsafe-inline'` CSP, HSTS preload, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and privacy-enhanced `youtube-nocookie.com` trailers.

## Development

```bash
cp .env.example .env
npm install
npm run verify
```

> This product uses the TMDB API but is not endorsed or certified by TMDB.
