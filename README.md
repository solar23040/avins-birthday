# Aven's 17th Birthday Website 🎉

A smooth, animated **Happy 17th Birthday** website built for **Aven** using **AngularJS 1.8.3**, **Tailwind CSS**, custom spring animations, canvas confetti/particles, gaming Easter eggs (**Valorant**, **Fortnite**, **Minecraft**), and a **Redis-cached Gift Wishlist** powered by Vercel Serverless Functions.

## Features
- **Level 17 Birthday Hero** with animated typewriter subtitle, glowing glassmorphism UI, floating orbs, and ambient particle canvas
- **Next Up: Fortnite** & **Future Engineer Exam Arc** sections with animated progress bars and interactive luck buffs
- **Smooth Animations**: Scroll-reveal directives, 3D tilt cards, shimmer buttons, side confetti cannons, and reduced-motion accessibility support
- **Interactive Gift Wishlist ("What do you want as a gift?")** cached with **Redis** (`/api/gifts` with `X-Cache: HIT/MISS` headers) and automatic `localStorage` fallback when hosted statically (e.g., GitHub Pages)
- **Hidden Easter Eggs (6 total)**:
  - **Valorant:** Click the card or type `valorant`, `ace`, or `clutch`
  - **Fortnite:** Click the card or type `fortnite` or `gg`
  - **Minecraft:** Click the card or type `minecraft` or `creeper`
  - **Engineer Buff:** Tap the **Level 17 Unlocked** badge 5 times
  - **Secret Terminal:** Click `secret.terminal()` or type `aven`
  - **Konami Code:** `↑ ↑ ↓ ↓ ← → ← → B A` (or click the secret pill)

## Deploying on Vercel with Redis (Recommended)
1. Import this repository in [Vercel](https://vercel.com/).
2. In your Vercel project, go to **Storage** → connect a **Redis** database (either Vercel Redis / Redis Cloud via `REDIS_URL`, or Upstash/KV via `KV_REST_API_URL` & `KV_REST_API_TOKEN`).
3. Deploy! The `/api/gifts` and `/api/stats` endpoints automatically detect `REDIS_URL` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) and cache requests with `X-Cache: HIT` / `MISS`.

## Hosting on GitHub Pages (Fallback)
You can also enable **Settings → Pages → Deploy from branch (`main` / root)**. When `/api/gifts` is unavailable, the AngularJS frontend automatically falls back to browser `localStorage` so everything still works smoothly.

## Local Preview
```bash
python3 -m http.server 8000
```
Open `http://localhost:8000` in your browser.
