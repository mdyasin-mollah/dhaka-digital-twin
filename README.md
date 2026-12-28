# Dhaka Digital Twin

A cinematic Three.js visualization prototype for central Dhaka, Bangladesh. The first milestone focuses on Motijheel, Paltan, Gulshan, Banani, Dhanmondi and Hatirjheel.

## Current milestone
- Three.js + Vite interactive 3D scene
- Sector selector and camera orbit/zoom
- Live building footprints and road geometry from OpenStreetMap via Overpass API
- Neon wireframe visual treatment
- Initial flythrough toggle

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. Click **INITIALIZE CITY** to request map features for the selected sector. Internet access is required for Overpass data.

## Data accuracy
OpenStreetMap building footprints and road geometry are community-mapped and vary by area. Building heights are used when tagged; otherwise the prototype applies a visual placeholder height. This is a visualization, not a survey-grade digital twin.

## Data attribution
Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL). Overpass API is a community service; respect its usage policy and avoid repeated bulk requests.

## Roadmap
1. Validate and cache sector datasets locally.
2. Improve building heights and landmark models.
3. Add Hatirjheel water surface, bridges and recognizable landmarks.
4. Add scripted camera paths and production-quality video rendering.
5. Add Remotion composition and MP4 export pipeline.
