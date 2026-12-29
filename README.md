# Dhaka Digital Twin

A cinematic, browser-based 3D exploration of Central Dhaka, built with Three.js and Vite. The experience focuses on six districts: Motijheel, Paltan, Gulshan, Banani, Dhanmondi and Hatirjheel.

## Features

- Interactive 3D city scene with neon wireframe building footprints and mapped road geometry.
- Six selectable Central Dhaka sectors with live OpenStreetMap data.
- Cinematic Catmull–Rom camera flythrough and manual orbit / zoom controls.
- Motijheel landmark marker for Shapla Chattar.
- Stylized Hatirjheel water and bridge accents when the Hatirjheel sector is selected.
- One-click 30-second browser recording. The scene is exported as a WebM video file.
- Responsive dark HUD interface and GitHub Actions production-build validation.

## Render a full cinematic MP4 in Google Colab

Open the ready-to-run notebook: [Dhaka Digital Twin Cinematic Colab](https://colab.research.google.com/github/mdyasin-mollah/dhaka-digital-twin/blob/main/colab/Dhaka_Digital_Twin_Cinematic.ipynb).

Run the notebook cells from top to bottom. It installs Blender and FFmpeg, downloads OpenStreetMap building and road features for the six selected sectors, creates a Blender scene using the editable `colab/timeline.json` shot plan, renders the animation, and exports an H.264 MP4. The first render can take a while, and Colab runtime limits / Overpass rate limits may affect completion. For a quicker test, reduce resolution, FPS, and duration in the settings cell.

The browser app remains the interactive preview; the Colab notebook is the offline cinematic video-production workflow.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Select a sector and click **INITIALIZE CITY**. The browser needs an internet connection to retrieve map features from Overpass.

## Create a cinematic clip

1. Open the app in a modern desktop browser (Chrome or Edge recommended).
2. Select a sector and initialize its map data.
3. Click **RECORD 30 SEC** and keep the tab open until the download starts.
4. The browser downloads a `.webm` video of the 3D canvas.

The built-in recorder exports WebM, not MP4. Convert it to MP4 with FFmpeg if an MP4 delivery format is required:

```bash
ffmpeg -i dhaka-digital-twin-motijheel-cinematic.webm -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -movflags +faststart dhaka-digital-twin.mp4
```

For best results, use a desktop browser and keep the app in the foreground while recording. Recording captures the 3D canvas; the surrounding HTML HUD is not part of the video.

## Data accuracy and limitations

- Building footprints and road geometry come from OpenStreetMap community data and vary in completeness by neighborhood.
- Explicit OSM building heights / level tags are used where available. Buildings without height metadata receive a clearly synthetic placeholder height for visual depth.
- The Shapla Chattar marker is an approximate visual landmark.
- Hatirjheel water and bridge accents are stylized visual elements, not surveyed shoreline or bridge geometry.
- This project is a cinematic visualization prototype, not a survey-grade or engineering digital twin.
- Overpass is a shared community service. Requests may be delayed or rate-limited; the app tries a secondary public endpoint if the primary endpoint fails.

## Data attribution

Map data © OpenStreetMap contributors, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. Overpass API is a community service; please respect its usage policy and avoid repeated bulk requests.

## Build

```bash
npm run build
npm run preview
```

GitHub Actions runs the production build on pushes and pull requests to `main`.
