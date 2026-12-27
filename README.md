# AyuShop — Full-Stack E-Commerce Web Application

AyuShop is a responsive, desktop- and mobile-friendly e-commerce web application built with **HTML, Tailwind CSS, JavaScript, Node.js, and SQLite**, engineered for fast Render deployment and search engine visibility.

## Features
- **Storefront & Categories**: Men, Women, Children, Winter Wear, Summer Wear, Groceries, Electronics, Home & Kitchen.
- **Light / Dark Theme Toggle**: Accessible directly from the navbar, persisted in `localStorage`.
- **SHA-256 Authentication**:
  - **Customer Registration**: Name, Email, Contact No. (numeric, max 10 digits), Address, Password (SHA-256).
  - **Admin Default Login**: `admin@gmail.com` / `Admin@321`.
- **Admin Control Center (`/admin`)**:
  - Add & update Categories
  - Add & update Items and prices (plus stock, discount %, featured flags)
  - Add & update Discounts (promo codes & bulk category discounts)
  - Add, view, update, and cancel Orders
- **SEO & Technical Blogs**:
  - Per-page Meta Title, Meta Description, Meta Keywords, Open Graph tags, and Schema.org JSON-LD (`WebSite`, `Product`, `BlogPosting`)
  - Dynamic `/sitemap.xml` and `/robots.txt`
  - 3 Technical Blogs with custom cover images (`/blogs` and `/blog/:slug`)

## Local Setup
```bash
npm install
npm run build
npm start
```
Open `http://localhost:3000`.

## Deploying on Render
1. Push this `AyuShop` directory to a GitHub repository.
2. On [Render](https://render.com), click **New + -> Blueprint** (uses `render.yaml`) or **New Web Service**:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Environment Variables**: `NODE_ENV=production`, `SESSION_SECRET=<random>`, `SITE_URL=https://your-app.onrender.com`
3. *(Optional for persistent SQLite across restarts)* Attach a Render Disk mounted at `/var/data` and set `DB_PATH=/var/data/ayushop.db`.

## Deploying on Vercel
This project includes [vercel.json](vercel.json) and the serverless entry point [api/index.js](api/index.js).
1. Import `ayushthakre41/ayushop` in [Vercel](https://vercel.com/new) (Framework Preset: **Other**).
2. Vercel runs `npm run build`, serves `public/` from CDN, and routes API/SSR/SEO paths to `api/index.js`.
3. Add environment variables `SESSION_SECRET` and `SITE_URL` (`https://your-project.vercel.app`) in Project Settings.
> **Note:** When running on Vercel (`VERCEL=1`), SQLite automatically initializes and seeds in `/tmp/ayushop.db`. Because `/tmp` on serverless functions is ephemeral across cold starts, use Render (with a Persistent Disk) or an external database if you need permanent serverless persistence.

## Ranking on Google & Bing Within a Month
1. After deploying to Render, submit `https://your-app.onrender.com/sitemap.xml` in **Google Search Console** and **Bing Webmaster Tools**.
2. Request indexing for `/`, `/blogs`, and each `/blog/:slug` technical post.
