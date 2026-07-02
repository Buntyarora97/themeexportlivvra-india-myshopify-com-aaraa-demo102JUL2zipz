# LIVVRA Ayurvedic E-Commerce Store

## Project Overview
A complete standalone e-commerce SPA (Single Page Application) for **LIVVRA** – a pure Ayurvedic wellness brand by **DR TRIDOSHA HERBOTECH PRIVATE LIMITED**.

Built as a single-HTML SPA served by a Node.js HTTP server. No framework dependencies.

## Company Details
- **Company:** DR TRIDOSHA HERBOTECH PRIVATE LIMITED
- **CIN:** U21003PB2025PTC066121
- **GST:** 03AAMCD1391C1Z1
- **FSSAI Lic:** 22126646000350
- **Address:** 20062 C, Street No. 4, Jujhar Nagar, Bathinda, Punjab – 151001
- **WhatsApp / Helpline:** 8958489684
- **Website:** livvraindia.com

## How to Run
The app is configured via the **Preview Server** workflow:
```
node preview-server.js
```
Runs on port 5000. Open the preview pane to see the live site.

## Architecture

### Files
- `preview-server.js` — Node.js HTTP server; serves the SPA + Cashfree API proxy endpoints
- `livvra-preview.html` — Complete SPA (~120KB) with all pages, cart, checkout

### Key Features
- **12 products** from CSV data embedded in JS
- **Hash-based SPA routing**: `#home`, `#products`, `#product/<handle>`, `#checkout`, `#order-success`
- **Cart drawer** (slides in from right, like Kasutam.com style)
- **Cart persisted** in `localStorage` (key: `livvra_cart`)
- **Product detail pages** with image slider, sticky ATC bar, tabs (description/benefits/ingredients/how to use/FAQs)
- **Collection page** with sidebar filters (category, price range) and sort
- **Cashfree payment gateway** integration (server-side order creation + payment verification)
- **Mobile bottom bar** with Home, Products, WhatsApp, Cart, Call
- **12+ homepage sections**: Hero slider, Trust strip, Categories, Best Sellers, Benefits, Ingredients, Stats, Testimonials, Media, FAQ, Newsletter, About/Footer

### Product Images
Product images are served from `/assets/<name>` and mapped in `preview-server.js` → `ASSET_MAP` to files in `attached_assets/`.

### Cashfree Integration
Set these in **Replit Secrets** (Tools → Secrets):
| Secret | Value |
|--------|-------|
| `CASHFREE_APP_ID` | Your Cashfree App ID |
| `CASHFREE_SECRET_KEY` | Your Cashfree Secret Key |
| `CASHFREE_ENV` | `sandbox` (testing) or `production` (live) |

Security: Amount is computed **server-side** from trusted price list. Payment is **verified server-side** before showing order success. Order IDs are cryptographically random.

## Design System
- **Colors:** Cream `#FDF5DC`, Green `#2D5A27`, Gold `#D4A017`
- **Fonts:** Playfair Display (headings), Poppins (body), Dancing Script (accent)
- **Style:** Kasutam.com-inspired premium Ayurvedic luxury look

## User Preferences
- WhatsApp number: 8958489684
- All products with real images should use `/assets/` paths (mapped in `ASSET_MAP`)
- Keep the existing SPA structure — do not convert to a multi-file framework
