# i-Store AR Demo

A prototype for the two i-Store concepts. It runs in the phone browser, with nothing to install.

| Page | What it is |
| --- | --- |
| `/istore/` | Landing page with both demos (shows a QR code on a desktop) |
| `/istore/size` | **Concept 1, AR Size Simulator.** Pick items or a preset; the page packs them into a 3D unit, recommends the smallest size that fits, and places the unit at real scale in AR |
| `/istore/nav?at=entrance` | **Concept 2, in-branch navigation.** Enter a unit number (or simulated LINE login); get the map, step-by-step directions, a camera arrow, and checkpoint QR scanning |
| `/istore/print` | QR posters (entrance + zone A/B/C + size simulator) to print and test navigation in an office |

Lives in `public/istore/` of this repo, so it deploys with Pin Hunt. Static pages, zero npm dependencies. CDN libraries: `@google/model-viewer@3.5.0`, `qrcodejs@1.0.0`, `jsqr@1.4.0` (only where BarcodeDetector is missing).

## Run

```bash
npm start            # http://localhost:8080/istore/
npm run tunnel       # + ngrok HTTPS URL for a real phone (camera, sensors and AR need HTTPS)
```

On Vercel it is served at `https://<your-app>.vercel.app/istore/` with the rest of the repo.

## How it works

**Size Simulator (`public/istore/size.html`, data and packer in `public/istore/furniture.js`)**
- Unit sizes (`SIZES`) are i-Store's 12 unit types from the size guide on i-store.co.th (Luggage, Locker, XS, S, M, L, XL, XXL, Premium, Garage), each with its own ceiling height. Source: `backend.i-store.co.th/api/size-guide/rooms`, read December 2026. Width/depth follow the orientation used by calcumate.i-store.co.th (narrow door side, deep unit).
- Item dimensions (`ITEMS`, cm) come from the item library of i-Store's calculator (calcumate.i-store.co.th). Three items it does not have (3-door wardrobe, boxed monitor, wine case) use typical sizes and say so. Items the calculator marks "Bottom only" stay on the floor.
- Packing: a heightmap over the unit floor; items go largest first, back to front, stacked up to the ceiling. Leftovers are moved to the front of the queue and packing retries. Upright items (fridge, wardrobe…) only turn around the vertical axis.
- Recommendation = the smallest unit, available at every branch, where every item packs. Branch-only units (Luggage, Locker 1 m², XXL) can still be picked. Items that do not fit are shown in red in front of the unit.
- The 3D model is a GLB written in the browser (`buildGLB`, no three.js) and shown with `<model-viewer>`:
  iPhone → AR Quick Look (USDZ generated on the fly), Android → WebXR (Chrome + ARCore). `ar-scale="fixed"` keeps real scale.

**Navigation (`public/istore/nav.html`)**
- Sample floor plan: 3 zones × 8 units (A-101 … C-108), 50 × 31 m.
- Position comes from QR codes (`?at=entrance | cp-A | cp-B | cp-C`), scanned in the page (BarcodeDetector or jsQR) or with the phone's own camera app. The chosen unit is kept in localStorage, so a checkpoint QR opened from the camera app continues the route.
- Camera arrow uses the **gyroscope only** (relative heading, no compass), because steel shutters make phone compasses unreliable indoors. "Re-aim" re-anchors it: face along the corridor and tap.
- Only the destination unit is labelled on the map, matching the privacy rule in the proposal.

## Placeholder data to replace

- Unit dimensions are i-Store's published estimates; confirm per branch (the size guide and the calculator disagree on a few heights, e.g. Premium 3.5 m vs 3.9 m)
- Real branch floor plans, unit positions and checkpoint locations
- Booking hand-off (the "Book this size" button only shows a summary) and real LINE login
