# 0923katouC.github.io

Personal website hosted with GitHub Pages.

**Website:** [https://0923katouC.github.io/](https://0923katouC.github.io/)

## Current structure

- `index.html` — homepage
- `photography.html` — photography landing page
  - `photography/travel.html` — travel archive, organized chronologically
  - `photography/topics.html` — themed photography: conventions, birds, astronomy, outdoor
- `academics.html` — research interests, academic background and publications
- `writing.html` — writing landing page
  - `writing/blog/` — public blog, with dated articles on science, technology and the future
  - `writing/fiction.html` — fiction
  - `writing/essays.html` — redirect to server-authenticated private essays and the protected collection list
- `projects.html` — games, AI tools, pond simulations and little toys
- `projects/ai/` — Physics Paper Eval, Research Atlas and Reactor
- `projects/games/` — detective, railway and card-strategy games
- `projects/toys/` — 3D models, imaginary radio and absurd inventions
- `assets/css/style.css` — site-wide styles
- `assets/js/main.js` — language switch and common behavior

## Navigation and motion

The site header stays fixed during scrolling. On phones the wordmark links
home and the language switch stays beside it, leaving a full row for the four
sections. Shared entry styles live in `assets/css/site-ui.css`. The language
preference script loads in parallel with styles and images. After changing
shared asset versions, run `python3 scripts/sync_site_head.py --apply` and
`python3 scripts/sync_site_head.py --check`.

The first paint uses the card animation in `assets/css/site-motion.css`.
Cards rise 10 pixels over 280 milliseconds, with a 40 millisecond stagger
capped at 120 milliseconds. Headings and navigation stay in place.
`assets/js/site-motion.js` observes cards below the fold and handles focus,
visibility and history. Presses scale controls once to 97% and release in
140 milliseconds. A language change fades the updated text over 180 milliseconds.

Where supported, same-origin View Transitions dissolve the background in
200 milliseconds. The project workbenches and their parent shelves keep
immediate navigation for repeated clicks. Reduced motion skips the entrances,
press scaling and transitions. The academic page uses the existing still
image in that mode and only starts the renderer when motion is allowed.

To test late script loading, presses, history, both languages, narrow screens,
image selection and reduced motion, serve the site via
`python3 -m http.server 8765 --bind 127.0.0.1` and run
`node tests/landing-browser.mjs` in another terminal. The test uses Playwright
with Chromium and accepts the same `PLAYWRIGHT_MODULE` and `ODD_SITE_URL`
environment variables as the project browser checks.

The original button interaction was inspired by
[BigNaiWa](https://yhsome.github.io/BigNaiWa/). The animation and navigation
code are specific to this site.

## Homepage entry images

The four homepage cards use responsive WebP images from `assets/images/home-entries/`, served directly by GitHub Pages. The corresponding original JPEGs are preserved in `assets/images/home-entries/originals/`, named `photography`, `academics`, `writing`, and `projects`.

Run `python scripts/build_home_entry_images.py` with Pillow installed to regenerate the 480px and 960px variants. The originals retain their full frame. `assets/css/home.css` controls subject placement and cropping.

Run `python3 scripts/build_responsive_backgrounds.py` with Pillow to rebuild
both sizes of the mountain background and the mobile photography inlays.
Portrait viewports up to a 4:5 aspect ratio use the centered 1024 × 1280
mountain image. Other viewports use 1920 × 1280. The photography cards choose
the workbench and film strip according to both viewport width and pixel density.

## Publication synchronization

The publication block in `academics.html` is synchronized with INSPIRE author record `2107075`.

- `.github/workflows/sync-inspire.yml` runs once per week and can also be started manually from GitHub Actions.
- `scripts/sync_inspire_publications.py` resolves the author's current INSPIRE BAI, queries the INSPIRE Literature API, and updates only the HTML between `INSPIRE_PUBLICATIONS_START` and `INSPIRE_PUBLICATIONS_END`.
- If the INSPIRE list has not changed, the workflow makes no commit.
- After a successful sync on `main`, the workflow explicitly requests a GitHub Pages build using `pages: write`, because pushes made with `GITHUB_TOKEN` do not trigger branch-based Pages builds. No-change runs also request a build so retries can recover a previous build-request failure.
- If the INSPIRE API returns no publications or fails unexpectedly, the script exits without erasing the existing publication list.

Run publication-sync regression tests with `python -B -m unittest discover -s tests -p 'test_sync_inspire_publications.py' -v`.

Run browser-script regression tests with `node --test tests/*.test.cjs` (Node.js 18 or later; no npm dependencies). These cover language switching when browser storage is unavailable and renderer fallback after texture-allocation failures. Run the full Python suite with `python -B -m unittest discover -s tests -v`; the volume-model tests require NumPy.

## Security notes

The GitHub Pages site is static and contains no private essay content or credentials. The essays entry links to a separate Cloudflare Worker at https://cmc-private-essays.cmc-private-essays.workers.dev, which verifies a fixed shared access key using a salted server-only PBKDF2 verifier before creating a server-stored session. Private R2 reads require a valid session and the current key version; changing the key invalidates old sessions. The old browser-only gate has been removed.

Never commit private essay text, access keys, credential verifiers, session records or private storage exports to this repository. The private service must keep R2 public access and preview URLs disabled, restrict its canonical hostname, and return no-store responses. Authorized readers can still save or share content they have read.


## Academic background renderer

The academic page uses a WebGL 2 adaptation of [baopinshui/NPGS](https://github.com/baopinshui/NPGS).
See the [upstream attribution, GPLv3 license and adaptation notes](assets/vendor/npgs/README.md)
for the rendering scope and source details.

The active scene contains only the black hole, its animated accretion disk and
lensed background stars. It restores the large framing from before the extra
objects, with higher-resolution central ray sampling. Earlier SPH experiment
files are retained as research records; the page does not load them.

## Pond experiment 001: Kerr black hole and accretion disk

Open [Pond simulations](https://0923katouC.github.io/projects/pond/) or the
[black-hole experiment](https://0923katouC.github.io/projects/pond/black-hole.html).
The page combines cached Kerr null-geodesic ray tracing, Page–Thorne thin-disk
emission and a time-dependent finite-volume 1D viscous disk. Magnetic stress is
prescribed; this is not a full 3D GRMHD calculation. Parameters, gas-ring injection,
frequency-shift and density views are interactive, with Chinese/English UI.

The academic-page renderer and its `1.0BH` baseline are unchanged. The new
renderer reuses the existing GPL-3.0-only Kerr geometry helpers with their attribution.
See [the equations, assumptions and papers](projects/pond/MODEL.md).

Run `node --test tests/*.test.cjs`; for actual GPU checks, serve the repository
with `python3 -m http.server 8765` and open `/tests/pond-gpu.html` and
`/tests/pond-kerr-geodesics.html`. No build or third-party JavaScript is required.

Camera interaction: drag the image to orbit, use the wheel or a two-finger
pinch to zoom. Arrow keys and +/- work while the image is focused; 0 resets
the view. Camera changes also work while paused. The renderer uses immediate
low-resolution camera previews followed by a refined, antialiased image.
Run `/tests/pond-camera-gpu.html` for the actual-GPU interaction checks.

## Games: Rain Night, Last Reel

The [Games collection](https://0923katouC.github.io/projects/games/) is linked
from the Games card in `projects.html`. Its first title is the original Chinese
mystery [雨夜最后一卷](https://0923katouC.github.io/projects/games/rain-reel/),
a relaxed 10–15 minute investigation with four locations, interviews, evidence
connections and a final accusation. There is no countdown.

- `projects/games/index.html` — bilingual games collection; the game itself is in Chinese.
- `projects/games/rain-reel/index.html` — game entry point.
- `projects/games/rain-reel/case-data.mjs` — original case text and solution data.
- `projects/games/rain-reel/state.mjs` — investigation rules and save validation.
- `projects/games/rain-reel/game.mjs` — interface, interviews and progression.
- `projects/games/rain-reel/game.css` and `scene.svg` — responsive styling and original illustration.

No build, third-party JavaScript, login or server API is required. Serve the
repository with `python3 -m http.server 8765` and open
`http://localhost:8765/projects/games/`. ES modules require an HTTP server;
opening the HTML directly as a local file is not supported.

Run the case progression and save-state checks with
`node --test tests/rain-reel.test.mjs` (Node.js 18 or later).

Progress and player notes are saved only in the current browser's local storage
under `cmc-rain-reel-v1`. Nothing is uploaded, and there is no cross-device sync.
If browser storage is blocked, the current session remains playable and displays
a save warning. Restart clears only this game's progress after confirmation.
Because the game is a public static site, its source includes the solution; the
normal interface reveals it only after the player completes the investigation.

## Letters from the Mist

[雾港来信](https://0923katouC.github.io/projects/games/fog-letter/) is an original
Chinese romantic mystery visual novel with three routes and six endings.
The game runs from the static site, with local illustrations, audio and subset
fonts. The story, puzzles and route logic live in `projects/games/fog-letter/`.
The game stores progress and unlocked illustrations under `cmc-fog-letter-v1`
in the current browser. Run `node --test tests/fog-letter.test.mjs` to exercise
all paths, puzzle answers, checkpoints and save restoration.

## 来自深圳 · Made in Shenzhen

[Walk through Minzhi](https://0923katouC.github.io/projects/games/from-shenzhen/#walk-1)
or [start with the atlas](https://0923katouC.github.io/projects/games/from-shenzhen/).
Select a layer with 1–7 and choose 步行探索 to enter on foot. Deep links use
`#walk-2` for the hanging district, `#walk-7` for the submerged city, `#5-2`
for Ping An Finance Centre, and `#view-5` for the Ferris wheel.

| Control | Action |
| --- | --- |
| WASD / mouse | Move and look around. Click to capture, Esc to release. Drag works without capture. |
| Shift / Space / C | Run, jump, or swim up and dive. |
| M | Open the street plan, choose a waypoint, or return to the atlas. |
| R / P / L / Q | Turn towards the platform, car, lift or keepsake. Hold W to follow, turn the mouse to leave the guide. |
| I | Find the walk-in room on this level, then use E to inspect its desk, receipt or message. |
| E | Board at the platform, confirm a stop, get out, use a lift, or pick up an item. |
| 1–7 / Enter | Select a destination on board and depart. V switches cameras and F changes travel time. |
| W / S / A / D in the car | Accelerate, brake or reverse, and steer left or right. Space brakes, X turns around at rest and G toggles steering assistance. |
| Touch | Use the left joystick, swipe on the right, and tap the gold interaction prompt. |

自动观光 retains the guided ride and can stop for walking. The station
stamps and street discoveries use separate local keys `cmc-from-shenzhen-v1`
and `cmc-shenzhen-keepsakes-1`. A browser that refuses storage can still play.

The rim is 1,000 m across. Station districts are at 0, 180, 304, 428, 552,
676 and 800 m below the surface. The current rail and road centre lines
measure approximately 12.52 and 12.88 km. Each district has a principal
584 × 440 m street plan beyond the curved edge. These are game dimensions.
The stations and the city landmarks share the same continuous world. The six lifts
lead to other walkable levels, including the underside of a hanging gallery.
In the seventh district the player can leave the seabed and swim freely.

In `projects/games/from-shenzhen/`, `route.mjs` defines metre coordinates,
gradients, tunnel limits and distance tables. `world.mjs` builds the shaft.
`districts.mjs`, `street-scenes.mjs` and `elevations.mjs` provide architecture,
interiors and elevated walks. Each of the seven rooms in `interiors.mjs` has
a reachable interaction point. `build-worker.mjs` sends typed geometry
buffers to the renderer, with a main-thread fallback for browsers without
module workers. `explore.mjs` handles walking, swimming, the
bicycle steering model, train stops and transfers. `wayfinding.mjs` derives
pedestrian routes from the collision footprints. Run
`node --test tests/*shenzhen*.test.mjs` for geometry and gameplay tests.

The project reuses the MIT-licensed Three.js modules at
`projects/games/rooftop-reunion/vendor/` and bundles a Ma Shan Zheng title
subset under the SIL Open Font License. The WebP views are renders of the
same model for browsers without WebGL 2. The map compresses distances,
imagines the old Baishizhou village and gives each district a fictional depth.

Architectural references include the [North Station park](https://cgj.sz.gov.cn/xsmh/gysz/twf/etly/content/post_10841304.html),
[old Baishizhou](https://www.sznews.com/photo/content/2017-06/19/content_16497076.htm),
[Gangxia North skylight](https://www.sznews.com/news/content/2025-10/28/content_31727259.htm),
[Futian civic axis](https://pnr.sz.gov.cn/attachment/1/1285/1285348/10537364.pdf#page=198),
[Shenzhen Stock Exchange](https://www.oma.com/projects/shenzhen-stock-exchange)
and [China Resources Tower](https://www.kpf.com/project/china-resources-tower).
The surrounding landscape draws on [Luohu's skyline](https://pnr.sz.gov.cn/attachment/1/1285/1285348/10537364.pdf#page=170),
[flowering highway interchanges](https://www.sz.gov.cn/cn/xxgk/zfxxgj/tpxw/content/post_11196217.html),
[Shenzhen's technology campuses](https://zjj.sz.gov.cn/xxgk/gzdt/content/post_12746366.html),
[the Bay Glory wheel](https://cgj.sz.gov.cn/xsmh/gysz/twf/bhxx/content/post_10841313.html),
[Yantian container terminals](https://www.sz.gov.cn/cn/xxgk/zfxxgj/zwdt/content/post_10469006.html)
and [the Yantian waterfront trail](https://swj.sz.gov.cn/ztzl/swhjs/swllx/content/post_11742583.html).

## After-hours games and toys

The Games collection also includes **末班列车调度室** (`night-train/`), ten
track-rotation puzzles with ordered stops, undo and saved progress, and
**额度保卫战** (`quota-arcade/`), a seeded card game about keeping a fictional
quota between 40% and 50%. It does not read or spend any account's real quota.

[雾港点灯 · Fog Harbor Lights](https://0923katouC.github.io/projects/games/fog-harbor/)
has eight lighthouse placement puzzles. Each chart has a unique solution that
follows from the reef numbers and straight sightlines. Hints explain one move
at a time, and each chart saves its own layout and undo history in the browser.

The [Little Toys collection](https://0923katouC.github.io/projects/toys/)
contains **不存在电台** (`rain-radio/`), eight fictional stations with original
text broadcasts and optional synthesized ambience, and **无用发明局**
(`odd-inventions/`), a configurable invention generator with changing SVG
blueprints, favorites, reproducible links and downloadable SVG posters.
Radio audio begins only after an explicit Play action and pauses when the page
becomes hidden. Returning to the page does not resume it automatically.

The radio and invention generator each keep their code and illustrations in their own directory.
They use native browser features, require no build step or third-party scripts,
and store progress or favorites only in the current browser. Blocked storage
does not prevent the current session from working. The bilingual collection
pages share `assets/css/playground.css`; `assets/js/playground.js` adds an
optional random-project button while preserving ordinary navigation links.

Run all game/toy model checks with `node --test tests/*.test.mjs` (Node.js 22
or later). `.github/workflows/odd-projects-check.yml` installs a pinned
Playwright version into the runner's temporary directory, serves the static
site, and exercises desktop and mobile pages in headless Chromium. It uploads
screenshots and a JSON report as a GitHub Actions artifact. The application
pages themselves have no npm dependencies.


### The Wandering Earth · Engineering models

[Six interactive viewers](https://0923katouC.github.io/projects/toys/3d-models/)
share navigation, the site's Three.js r180 distribution and locally hosted rendering
passes. Each model loads in its own page. The controls include assemblies, cutaways,
individual motion controls and flight around Gabon. The terminal's coastal menu
can place the propulsion engine and the launch station at the same scale. This
comparison is a layout study.

The [planetary engine](https://0923katouC.github.io/projects/toys/planetary-engine/)
has a selectable 11,000 m propulsion configuration and an 8,614 m steering
configuration. The elevation view uses an orthographic camera and a common zero
plane, excluding exhaust. The two versions share an interpretive mechanical design.
See the in-viewer notes for the film and visual-effects references.

The Everest section samples four Copernicus GLO-30 tiles around the summit.
A local correction falls to zero 600 m from the peak. The cylindrical stand
represents elevations below 4,000 m. [Copernicus Digital Elevation Model
(DEM)](https://registry.opendata.aws/copernicus-dem/) accessed 2026-12-27.
Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and
© Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the
European Union and ESA; all rights reserved.

Run `node --test tests/planetary-models.test.mjs` for the six links, survey grid,
physical dimensions, and joint demonstration. The viewer modules run directly
on static hosting. The shared `model-kit/render.js` contains the Three.js r180
postprocessing passes, RoomEnvironment and Water, with its MIT license in that
directory.

## Pond experiment 002: The Orbit Atlas

[Open the orbit atlas](https://0923katouC.github.io/projects/pond/orbits/).
Select specific energy E and specific angular momentum L in a Newtonian
point-mass potential and compare circular, elliptic, parabolic and hyperbolic
orbits. Linked views show the effective potential and radial phase portrait.
Up to five retained trajectories share the same scale and physical time.
The Chinese interface supports pointer, touch, keyboard and reduced motion.

Universal-variable Kepler propagation remains continuous across E=0.
See [definitions, equations and display limits](projects/pond/orbits/MODEL.md).
Run `node --test tests/orbits.test.mjs`; the existing odd-projects workflow
also runs `tests/orbits-browser.mjs` with desktop/mobile screenshots.



## Pond experiment 005 · Space elevator

[Launch from Gabon](https://0923katouC.github.io/projects/pond/space-elevator/),
[return from Ark](https://0923katouC.github.io/projects/pond/space-elevator/#trip=return&s=0)
or [inspect the flight plots](https://0923katouC.github.io/projects/pond/space-elevator/curves/).
Each 35,786 km journey has a ten-minute cut and a 70-minute real-time clock.
The plots and chapters link to the same instant with `#s=` in presentation
seconds. Press H for a clean view, E for the engine pod, I for the shield,
4 for the cabin, W for the drive or 1 for tracking.

Ascent starts from rest with constant jerk. The car clears the 1,000 m
electromagnetic launcher at 14.35 s, passes Mach 1 at 2,000 m above the
pad at 18.08 s and reaches 10 g at 48.29 s. It holds that acceleration
for 60 seconds. The return starts with clamp release, three discrete
firings and a full 10 g burn from 6.2 to 66.2 s. Engine cases extend,
turn 180° and reseat before retrofire.

For fixed car mass and exhaust speed, relative jet power follows the
magnitude of the engine's share of acceleration divided by 10 g. The
nominal jet length scales with the square root of relative power. The
curves and both CSV files expose power and nominal plume length. Shock cells
stay anchored to the nozzles as bright material moves through them.

For the return, the car carries a deployable support inspired by the
[official design notes](https://www.gcores.com/articles/161691) and
[the director’s description of water freezing on a support](https://k.sina.cn/article_3710258141_vdd260bdd019019cpm.html?from=science).
[Inspect the underside](https://0923katouC.github.io/projects/pond/space-elevator/#trip=return&s=493&view=shield)
to see water supplied through the six grid panels. The shield grows from
the supplied material. On an 81 × 69 grid, a small finite-volume model
updates liquid transport, freezing, evaporation and mechanical removal.
The surface, entrained droplets and steam share this time history.
[Dynamic pressure](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/dynamic-pressure/)
and a quadratic drag estimate govern water penetration and sweep-back.
A relative [convective heating proxy](https://ntrs.nasa.gov/api/citations/20140010735/downloads/20140010735.pdf#page=56)
controls the supply and phase-loss rates. The [re-entry plume](https://0923katouC.github.io/projects/pond/space-elevator/#trip=return&s=501)
advects the larger and finer luminous structures at different fractions of
the relative airspeed. Playback limits their step during time compression
so rapid motion stays visible. The water and ice inventories
are in relative units. Neither the material response nor the propulsion
system is calibrated against a real vehicle.

The project serves native modules and reuses the site's Three.js r180 files.
The model uses a moving origin. Small screens and reduced-data connections
load smaller textures. A one-minute video is available on demand in the guide
and on browsers without WebGL 2. Earth imagery, terrain credits and modeling
assumptions are in the flight guide.

Run `node scripts/elevator-telemetry.mjs` to regenerate the two public CSVs.
Run `node --test tests/space-elevator.test.mjs` to check the clocks,
trajectories, actuators, sound cues and downloadable telemetry.

## Pond experiment 006 · F1 wind tunnel

[Open AEROLAB](https://0923katouC.github.io/projects/pond/wind-tunnel/) and press
G to open the garage. Use the bracket keys to change cars while retaining
wind speed, yaw, camera and display settings. In smoke mode, click a wing or
a wheel to find an upstream stream close to that part. The guide exports the
selected car in its reference pose as a self-contained GLB. Local GLB, OBJ
and STL imports stay in the browser.

| Season | Car | Wing control | Visual references |
| --- | --- | --- | --- |
| 2005 | [Ferrari F2005](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=f2005) | Fixed | [Silverstone](https://commons.wikimedia.org/wiki/File:Michael_Schumacher_2005_Britain.jpg), [dimensions](https://www.crash.net/f1/news/51287/1/ferrari-f2005-technical-specifications) |
| 2011 | [Red Bull RB7](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=rb7) | Rear DRS | [Red Bull](https://www.redbullracing.com/int-en/cars/rb7), [launch photos](https://www.ausmotive.com/2011/02/01/red-bull-racing-unveils-2011-f1-car.html) |
| 2015 | [Mercedes W06](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=w06) | Rear DRS | [F1 launch](https://www.formula1.com/en/latest/article/mercedes-officially-unveil-their-title-defender.7KV1jxWBuOzzuRSMbt0wTA) |
| 2020 | [Mercedes W11](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=w11) | Rear DRS | [Mercedes race livery](https://www.mercedesamgf1.com/news/5-questions-about-our-new-2020-f1-livery-answered) |
| 2025 | [Red Bull RB21](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=rb21) | Rear DRS | [Red Bull](https://www.redbullracing.com/int-en/cars/rb21) |
| 2025 | [McLaren MCL39](https://0923katouC.github.io/projects/pond/wind-tunnel/?car=mcl39) | Rear DRS | [McLaren](https://www.mclaren.com/racing/formula-1/2025/mclaren-racing-unveils-mcl39-livery-for-2025/) |
| 2026 | [Ferrari SF-26](https://0923katouC.github.io/projects/pond/wind-tunnel/) | Front and rear flaps | [F1 gallery](https://www.formula1.com/en/latest/article/gallery-check-out-every-angle-of-ferraris-2026-f1-car.7HdOPtJJwN5VHJ8XAWVtuS) |

These visual reconstructions use approximate sections and representative liveries.
The browser generates the geometry and paint. Only the selected car needs its
baked vertex shading. Press T to switch between the original potential-flow
display (36 mm voxels, illustrative wheel wakes and tip vortices) and the
[unsteady 3D solver](https://0923katouC.github.io/projects/pond/wind-tunnel/?solver=real).
Try the [horizontal velocity slice](https://0923katouC.github.io/projects/pond/wind-tunnel/?solver=real&slice=1).
The arrows show the in-plane velocity and colour represents the local speed
relative to the inlet. Hover or tap the slice to sample the flow.

A Web Worker rasterizes the current triangles at twice the linear resolution
of a staggered Cartesian grid. The 144 × 33 × 66 interior cells have 80 mm
spacing, or 96 × 22 × 44 cells at 120 mm on smaller devices. Each time step
backtraces the face velocities, applies coarse viscous mixing and wall shear,
then projects the velocity using a red-black pressure solve. A separate axial
pressure correction balances the volume flux through each open cross-section.
The ground belt
moves with the longitudinal component of the incoming air. Tyre wall velocities
approximate rolling for the built-in cars. The dynamic solver uses
[semi-Lagrangian advection](https://developer.nvidia.com/gpugems/gpugems3/part-v-physics-simulation/chapter-30-real-time-simulation-and-rendering-3d-fluids)
and [vorticity confinement](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu)
to retain rotation lost to interpolation. Flow reversal and separation can
develop on custom shapes as well. Streamlines use one snapshot. Smoke joins
successive parcels released from each nozzle and advected through the changing
field. Only the visual copies sent to the renderer are quantized.

This is a qualitative, incompressible model with coarse boundary conditions.
Narrow gaps, tyre motion and boundary layers are under-resolved. Avoid using
it to estimate drag, downforce or lap times. Run
`node --test tests/wind-tunnel.test.mjs tests/wind-fluid.test.mjs`
to check geometry, the garage, both worker paths, boundary flux, divergence,
wake formation and smoke transport.

To exercise both players in a browser, serve the repository root on port
8765 and run `node tests/pond-browser.mjs`. Set `PLAYWRIGHT_MODULE` to an
external Playwright module and `CHROME_PATH` to a local Chrome executable
when using an isolated installation. `ODD_SITE_URL` selects a different origin.

## Research tools

[Physics Paper Eval](https://0923katouC.github.io/projects/ai/physics-paper-eval/)
includes a bilingual preview of the two score-only models from
[version 2.3.0](https://github.com/0923katouC/physics-paper-eval/releases/tag/v2.3.0).
The local `calibration.mjs` contains the weights, field normalizations, regression
parameters, classes and sampling shares from the offline calculator. The preview
does all calculations in the browser. The full release provides text features,
case review and the blind evaluation workflow. The MIT notice is in
`projects/ai/physics-paper-eval/LICENSE`.

[Research Atlas](https://0923katouC.github.io/projects/ai/research-atlas/)
presents the four workspaces documented in the
[Better_zotero fork](https://github.com/0923katouC/Better_zotero).
Mac beta downloads go to the upstream releases.

## AI tool 001: Reactor

[Open Reactor](https://0923katouC.github.io/projects/ai/reactor/) from
Odd Projects → AI Tools. The default **接入整机声音** input connects to the
Mac menu-bar helper in `projects/ai/reactor/desktop/`, capturing the mixed
output of all applications without a source chooser. First use requires
macOS system-audio permission and may require browser local-network permission.
The native helper exchanges only frequency bins and signal level over an
authenticated loopback connection. Setup and build instructions are in the
helper directory. Browser sharing and local audio files remain available as
explicit fallback inputs.

The original renderer, rod array, camera controls and bloom are adapted from
[tol127/reactor-webgl](https://github.com/tol127/reactor-webgl), revision
`58ca8bf53a32042fa247185c384537ed1ec82b8a`, itself based on
`wzk112/reactor-audio-visualizer`. The original copyright and license are kept
in `projects/ai/reactor/LICENSE`. The adaptation adds display-audio capture,
site navigation, a collection entry, cancellation and end-of-sharing cleanup,
mobile layout fixes, and Chinese labels. Rendering uses a 1.5× intermediate
resolution instead of the upstream 2× to reduce graphics memory use.

Captured audio feeds only the frequency analyser, never the speaker output.
The browser also supplies a video track; the page does not display, record or
transmit its frames. Stopping, changing inputs, ending browser sharing or
leaving the page releases every capture track. Captures that resolve after
cancellation are released immediately. All processing stays in the browser;
there is no upload. The static website needs no build step; the optional Mac helper is built locally.

Run `node --test tests/reactor-capture.test.mjs` for stream lifecycle checks.
`tests/reactor-browser.mjs` runs in the existing browser-check workflow. It
uses a generated tone as a shared stream to check real frequency analysis,
no playback of captured sound, stop/retry/cancellation, file fallback and
responsive layout. Native browser/operating-system picker availability still
depends on the visitor's device.

## Public blog

The public blog at `writing/blog/` is part of the Writing collection. Articles
are static HTML with native section links, source references and print styles;
no build step or additional JavaScript is required. Navigation is bilingual;
each article declares its own language, and the current article is in Chinese.

To add a post, create an article page in `writing/blog/`, retain its publication
date and canonical URL, and add a dated entry to `writing/blog/index.html`.
The shared reading layout is in `assets/css/blog.css`.
