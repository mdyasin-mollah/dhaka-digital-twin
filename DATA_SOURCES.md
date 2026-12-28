# Data sources and attribution

## OpenStreetMap
The prototype requests building and highway ways from the Overpass API. © OpenStreetMap contributors, licensed under the Open Database License (ODbL). Attribution: https://www.openstreetmap.org/copyright

## Important limitations
- OSM coverage and tagging completeness vary by neighborhood.
- Building heights are often missing. The prototype uses a clearly approximate fallback height in those cases.
- This project does not claim that generated geometry is an authoritative or survey-accurate 3D representation.
- Cache downloaded extracts and follow Overpass public-instance usage policies before scaling to larger areas.
