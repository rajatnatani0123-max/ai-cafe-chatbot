# Atelier Café — Cinematic 3D Specialty Coffee House & AI Concierge

An ultra-premium, interactive 3D coffee brand experience built with HTML, CSS, JavaScript, and Three.js (WebGL), paired with the Botpress AI Café Concierge.

## Features
- **Real-time 3D WebGL Hero & Scroll Choreography** (`js/scene3d.js`): Sculpted obsidian porcelain espresso vessel with antique gold trim, procedural studio PMREM reflections, custom GLSL animated tiger-striped crema, curling steam particles, and orbiting 3D roasted coffee beans.
- **Interactive Lighting & Ritual Controls**: Drag-to-orbit 3D vessel, 3 studio lighting moods (*Nocturne*, *Dawn Crema*, *Single Origin*), and a 3-movement Craft & Ritual selector that smoothly guides the 3D camera.
- **Tasting Dossier & Curated Collection**: Category filtering, live search, 3D hover tilt cards, detailed origin & flavor-note modal (`js/menu-data.js`), interactive tasting bag drawer, and demo table reservation pass.
- **Botpress AI Concierge**: Integrated Botpress Webchat bubble preserving menu, pricing, opening hours, and FAQ alignment.
- **Zero-build static hosting**: Ready for GitHub Pages and Vercel without build steps.

## Run locally
Start a local static server (required for ES modules):
```bash
python3 -m http.server 5500
```
Then visit `http://localhost:5500`.

## Botpress setup
1. Create and publish a bot in [Botpress](https://botpress.com).
2. Add café menu, prices, opening hours, and FAQ content to its knowledge base.
3. In the Botpress Webchat integration, copy the official embed snippet/configuration URL.
4. Keep private tokens and secret keys out of the repository.

## Deploy
### Vercel
Import this repository in [Vercel](https://vercel.com), use framework preset **Other**, leave build command empty, and set output directory to `.`.

### GitHub Pages
Repository Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
