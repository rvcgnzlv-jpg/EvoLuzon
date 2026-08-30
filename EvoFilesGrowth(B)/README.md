# EvoLuzon

An interactive digital exhibit prototype for the study *"Effectiveness of the
EvoLuzon Interactive Digital Platform in Enhancing Grade 11 Students'
Understanding of Homo luzonensis and Human Evolution."*

Built as a "museum exhibit + virtual dig," structured around David Kolb's
Experiential Learning Theory: **Explore → Reflect → Learn → Apply.**

## Running it

No build step, no dependencies to install. Either:

1. Double-click `index.html`, **or**
2. Serve it locally (recommended, avoids any browser file:// restrictions):

   ```bash
   cd evoluzon
   python3 -m http.server 8000
   # then open http://localhost:8000
   ```

## Structure

```
evoluzon/
├── index.html          All markup, all sections
├── css/
│   └── style.css       Design tokens + every component style
├── js/
│   ├── data.js          All educational content (fossils, timeline, quiz, modules)
│   ├── app.js           Shell: nav, hero particles, XP/badges, torch mode, sound
│   ├── content.js        Renders Explore, Gallery, Timeline, Modules, Compare, Reflection
│   └── quiz.js           Final assessment engine (MCQ, T/F, matching, ordering)
└── assets/
    ├── images/          Placeholder folder for photos/illustrations
    ├── models/          Placeholder folder for 3D fossil scans (.glb/.gltf)
    ├── audio/           Placeholder folder for the cave ambience track
    └── icons/           Placeholder folder for custom iconography
```

## What's a placeholder right now

Everything here is fully interactive and functional, but a few assets are
intentionally simplified so the prototype runs with zero external files.
Swap these in before a public defense/demo:

- **Cave scene (Explore section):** an illustrated SVG cross-section stands
  in for a photographed or photogrammetry-based rendering of the real Callao
  Cave. The interaction (pan, hotspots, info cards) already works — only the
  artwork needs replacing. See `renderExplore()` in `content.js`.
- **Fossil cards:** front faces use emoji icons instead of photographs or
  3D-scanned models. Rotating 3D fossil viewers (e.g. via `<model-viewer>` or
  Three.js loading a `.glb`) can be dropped into `.fossil-face-front` in
  `content.js` without changing any surrounding logic.
- **Infographic and map tiles:** dashed placeholder boxes mark where a
  designer should drop finished migration maps and comparison graphics.
- **Cave ambience audio:** `assets/audio/cave-ambience.mp3` does not exist
  yet — add a royalty-free ambient recording there and the sound toggle in
  the nav bar will play it automatically.

## Tuning the cave's shape

The 3D cave (Explore section, `js/explore3d.js`) is built from
`Explore3D.zones` — an ordered list of control points along the
tunnel's length (`z`), each with a `halfWidth` and `ceiling`
height. Both the *visible* tunnel geometry (`buildCaveShell`) and
the *walkable* footprint (the collision clamp in `updateMovement`)
read from this same table, so they can never disagree — widen or
narrow a zone there and both the walls and the invisible walls
move together. `getCaveHalfWidthAtZ(z)` / `getCaveCeilingAtZ(z)`
interpolate between zones for any given depth.

Artifact and hotspot positions live in `data.js`
(`caveArtifacts`, `caveExtras`, `caveHotspots3D`) — if you move a
zone's width, double-check any artifact/hotspot near that depth
still has enough margin (there's no automatic check at runtime).

**Spacing rule:** every interactive point's floating label fades
in within `LABEL_SHOW_DISTANCE` (2.8 units, in `explore3d.js`).
Keep any two artifacts/hotspots at least ~5.6 units apart
(`2 x LABEL_SHOW_DISTANCE`, straight-line distance, not just along
Z) or their labels can appear at the same time and overlap.

**Current status: fixed, but with thin margins.** The cave's
overall dimensions (`Explore3D.zones`) were deliberately kept at
the original 8-zone, 46-unit footprint on request — only the 14
positions in `data.js` and `LABEL_SHOW_DISTANCE` changed. Fitting
14 safely-separated points into that fixed, already-narrowing
space (width drops from 7.2 to 5.0 over the last ~7 units before
the evolution alcove) left the tail's worst-case margins at only
~0.2 units above the hard failure point (skull at `z=-32.2`,
species-comparison at `z=-30.5`) — real safety, verified with a
Node script computing all 91 pairwise distances, but not much
headroom. If repositioning anything near the deep-chamber /
evolution-alcove boundary, re-run that check rather than eyeballing
it; a small nudge there is more likely to break something than
elsewhere in the cave.

## Environmental systems (explore3d.js)

Added in the most recent visual pass — all procedural, no external
texture/model files, all built from `buildProceduralCave()`:

- **`buildCaveShell`** — 16-point ring profile (up from 11) swept
  along the tunnel, with coherent multi-frequency jitter (not pure
  per-vertex noise) and a depth-based dry-limestone → wet-limestone
  vertex-color gradient, plus streak-based crack/mineral darkening.
- **`buildRockFormations`** — stalactites/stalagmites/boulders each
  now come in two geometry variants (not one shape repeated), plus
  a wall-protrusion instanced pass (small rock outcrops/shelves
  stuck flush to the walls) added at the end of the same function.
- **`buildVegetationGradient`** — custom fern/grass blade geometries
  (not spheres) plus moss, all `InstancedMesh`, density biased
  toward the entrance via `Math.random()^exponent` (higher exponent
  = steeper falloff — ferns fall off fastest, moss slowest).
- **`buildRootsAndVines`** — `TubeGeometry` roots/vines near the
  entrance ceiling, built in local space so they sway (see
  `updateVineSway`) from their actual attachment point.
- **`buildFloorDebris`** — small instanced pebbles/rubble, purely
  visual (no collision to catch on).
- **`buildWaterFeatures`** / **`buildDripStations`** — instanced
  puddles, one animated stream ribbon (`updateStreamFlow`), and 5
  drip stations with a real state machine (waiting → falling →
  rippling, see `updateDripStations`) rather than a static decal.
- **`buildCreatures`** — 2 bats on a slow looping flight path, a
  handful of drifting insects near the entrance.
- **`buildAtmosphere`** — soft entrance light-shaft planes, a mist
  `Points` cloud near the stream, both additive-blended and low-
  opacity.
- **`buildGradientFillLights`** — two modest non-shadow-casting
  point lights (mid-cave, deep-chamber) so "moderate light, flashlight
  starting to matter" and "mostly flashlight" read as genuinely
  different zones, on top of the existing entrance-spotlight falloff.

Total added draw calls: roughly +45 (rock formation variants, drip
stations' individual meshes, atmosphere, creatures). Combined
scene total is in the neighborhood of 70 draw calls — comfortably
fine for a modern browser at this geometry complexity, but if a
future pass adds much more, the drip stations (15 individual
meshes for 5 stations, not instanced, since each needs unique
per-station state) are the first candidate to consolidate.

## Content accuracy note

Scientific content (dates, discovery details, morphology) reflects the
published 2019 description of *Homo luzonensis* from Callao Cave, Cagayan,
led by Dr. Armand Salvador Mijares with an international research team.
Content is intentionally simplified for a Grade 11 reading level — always
cross-check specific figures against the current peer-reviewed literature
before using this in a formal research defense.

## Accessibility

- Full keyboard navigation, including the cave scene (A/D or arrow keys to
  pan, Tab + Enter to open hotspots).
- Visible focus states throughout.
- `prefers-reduced-motion` is respected (particle field and CSS animations
  pause/shorten automatically).
- "Torch mode" toggle in the nav swaps to a high-contrast light theme.
