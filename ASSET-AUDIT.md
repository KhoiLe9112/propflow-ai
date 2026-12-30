# Asset Audit — PropFlow AI (Phase 1 MVP)

**Audit Date:** 2026-12-30  
**Status:** CLEAN — Ready for public portfolio deployment (Vercel Hobby static export)

## 1. Photography (`public/images/listings/`)
- **Total files:** 31 local `.jpg` images downloaded directly from `images.unsplash.com`.
- **License:** Unsplash License (free for commercial & non-commercial use, zero MLS/broker watermarks).
- **Zero template assets reused:** No images copied from `D:/AntigravityTools/realtor-clone-next/public/assets/images/`.
- **Offline/broken-image fallback:** `SafeImage` renders a clean warm-neutral architectural placeholder SVG if any image fails to load.
- **Full source list:** See [`public/images/attribution.md`](public/images/attribution.md).

## 2. Typography
- `Lora`, `Plus Jakarta Sans`, `Inter` loaded via `next/font/google` (SIL Open Font License) with full system font fallbacks.
- Zero references to proprietary `galano-grotesque-alt` font.

## 3. Branding, Maps & Third-Party Artifacts
- **Brand logo & favicon:** Original geometric SVG (`public/favicon.svg`, `src/components/ui/Logo.tsx`).
- **Map tiles:** Real **Leaflet + OpenStreetMap** standard tiles (`tile.openstreetmap.org`, $0, zero API key, zero watermark) with CSS-tuned Dark Mode basemap styling and full attribution. *(CARTO's public basemaps returned an `API KEY REQUIRED` watermark during visual QA on 2026-12-30, so OpenStreetMap direct tiles were selected instead.)*
- **Removed legacy template artifacts:** Zero `realtor.com` links, `nar-logo`, `VU-logo`, `house-logic`, `greatschools`, `div-gpt-ad`, `lb1_container`, `MobileBanner`, `seoLinks.ts`, or `/news` route.
