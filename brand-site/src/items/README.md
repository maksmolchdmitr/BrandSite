# Interactive item collection

Open `/?page=items` for the catalog or `/?page=items&item=quiet-garden` for the model. The catalog and viewer are lazy-loaded;
Three.js loads when an exhibit opens. Only the garden downloads the 4.6 MB GLB.
All models, textures, audio and Draco decoders are served locally.

Drag the garden to orbit, scroll/pinch to zoom, or reset the view. Grabbing the
visible brass dial takes priority over orbiting: clockwise movement speeds up
the scene (0–3×), counterclockwise slows it down. A centre grab supports horizontal
dragging. The dial rotates around its
exported local axis after mixer updates, independently of the baked scene clip.

The model contains real skinned leaf animation and a four-second scene loop.
Sampler timestamps are normalised once per shared array, preserving synchronisation.
Both exhibits use the same controls for help, reset, fullscreen, pause,
camera selection and sound. The garden has four camera angles. Sound starts
off in both exhibits and needs a click. Quiet rain, drops and leaf
rustle follow the playback rate; dial detents generate brief filtered clicks.
Explicit mute is respected on later dial gestures. Pause/zero speed stop ambient
sources, hidden tabs suspend playback, and navigation disposes GPU/audio resources.

## Validation

From `brand-site`: `npm run test:items` and `npm run build`.

## Regenerating the model

The source is the personally created Quiet Garden Blender scene, not a stock model.
The `.blend` source stays outside this web repository. With Blender's glTF exporter
and Draco support installed, run from the repository root:

```sh
blender -b /path/to/quiet-garden.blend --python-exit-code 1 --python tools/export-items.py -- /tmp/garden-export
```

The exporter preserves armatures, combines static meshes, bakes ceramic/copper
colour maps and adds a named `WeatherDial` pivot plus `WeatherDialAxis` marker.
Copy the generated GLB and model-info.json to `public/items/quiet-garden/`.
GLB axis conversion must be read from the marker rather than hard-coded.
The poster and three quiet audio loops are separate assets from the same scene.
Google's Draco runtime is bundled under its Apache 2.0 license in `public/items/draco/`.

## Semyonov Fountain

Open `/?page=items&item=semenov-fountain`. Drag to orbit, right-drag to pan,
scroll or pinch to zoom, or use the shared keyboard/gamepad controls. The view
selector offers the waterline, bowls, pond, boardwalk, overhead view, two sides
of the cultural centre and the park. Reset returns to the fountain.

Seven additional camera positions approximate six photographs and the
[street panorama](https://yandex.ru/maps/org/fontan/59941414015/?l=stv%2Csta&ll=44.491766%2C56.788045&panorama%5Bdirection%5D=48.973284%2C-4.443564&panorama%5Bfull%5D=true&panorama%5Bpoint%5D=44.490677%2C56.787946&panorama%5Bspan%5D=118.492656%2C60.000000&z=16.76).
The two banks, the entrance, the circular path and the aerial view use the
reference image dimensions and an estimated focal length. At other aspect
ratios the viewer adjusts the field of view while keeping the camera position.
Street imagery was used for visual comparison only. Camera poses, tree
locations and architectural details are estimates from several dates.

Hold the sound button or press Down Arrow to open the mixer. Both ambience
loops were generated with Sound, high-pass filtered, levelled and crossfaded.
The street loop is a 46-second stereo reconstruction. It gets quieter at
night and away from the roads. Water follows distance from the fountain.
Only the street loads in winter. Both pause with playback or a hidden tab.

The geometry in `semenovFountain.js` and `semenovPond.js` is generated locally.
The view from above follows the [regional press service photograph](https://ih.gipernn.ru/hvoerwt97tda8_iddx9i_w-1200_wm-0.jpeg)
[printed by GiperNN](https://www.gipernn.ru/zhurnal/razvitie-regiona/stati/gid-po-blagoustroystvu-kak-izmenilis-malye-goroda-v-nizhegorodskoy-oblasti).
The [map outline](https://www.openstreetmap.org/way/114688916) gives an estimated
72 × 30 m footprint. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under the Open Database License. The banks use metres, scaled to match the
fountain model. Float centres and deck positions are estimated from the photo.

The tier profiles and jets follow [ground photographs](https://www.nashi-progulki.ru/ru/list/article.php?id=4112)
and a [local report](https://www.vgoroden.ru/statyi/odin-den-v-stolice-zolotoy-hohlomy-uyutnyy-reportazh-iz-semenova-v-nizhegorodskoy-oblasti).
The deck view is based on [photo 59](https://ir.vgoroden.ru/rcofmhxv8d8wo_w42i36_w-1200/odin-den-v-stolice-zolotoy-hohlomy-uyutnyy-reportazh-iz-semenova-v-nizhegorodskoy-oblasti-fotografiya-59.jpeg) of the local report.

The [cultural centre footprint](https://www.openstreetmap.org/way/114688965)
and [park](https://www.openstreetmap.org/way/215982104) are aligned with the
pond. The layout includes the [circular walk](https://www.openstreetmap.org/way/1076995313)
and [two](https://www.openstreetmap.org/way/88887416) [alleys](https://www.openstreetmap.org/way/205463102).
The [main entrance photo](https://www.komandirovka.ru/sights/semenov/gorodskoy-dom-kulturyi/)
and [wider elevation](https://nn.kassir.ru/doma-kultury/tsentr-kulturyi-i-iskusstva-gsemenov)
show the portico and the adjoining wings.
[Footage from 2023](https://rutube.ru/video/247a6a5ab2dd41f31cf458742be30c1f/)
shows the entrance at 05:15, the opposite elevation at 05:25 and the park
at 05:35. The earlier blue retaining wall predates the timber deck.
Heights, ornament, planting and window positions are estimates. Cars, speculative
street buildings and a likeness of the memorial bust are omitted.
The geometry uses summer photographs from multiple dates and viewpoints.
Of the 26 views, 11 approximate street panoramas at five camera centres,
six match ground or aerial photographs and nine are free inspection views.
No photographs of the site are bundled. The catalog poster is a WebP capture of the
viewer canvas at 840 × 840.

`fountainWater.js` uses a planar reflection, procedural ripples and ballistic
particles. Surface detail fades below the pixel footprint. Drops follow short
projected trails so a subpixel highlight covers neighbouring pixels smoothly.
All water shaders share one clock so pausing freezes ripples and
droplets while leaving the camera usable.


### Summer materials

The facade, ground and tree materials are loaded locally on opening the fountain.
The WebP textures are conversions of [CC0 assets from Poly Haven](https://polyhaven.com/license).
[Cloud Layers](https://polyhaven.com/a/cloud_layers) supplies the sky above the skyline.
The material samples are [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey),
[Bark Brown 01](https://polyhaven.com/a/bark_brown_01),
[Grass Path 2](https://polyhaven.com/a/grass_path_2),
[Worn Asphalt](https://polyhaven.com/a/worn_asphalt),
[Brick Pavement](https://polyhaven.com/a/brick_pavement) and
[Plastered Wall 05](https://polyhaven.com/a/plastered_wall_05).
Foliage, sign lettering and modelling details are generated in the browser.

### Street model and interaction

The 26 views include six photo poses, eleven street directions and a view
of the complete model.
The model is grouped on a closed, chamfered plinth with a brass edge.
The web viewer keeps moving parts, vegetation, water and materials separate
under one root so they can be animated and switched independently.

Street-facing sections were compared visually with Yandex panoramas on
[Kirova](https://yandex.ru/maps/?panorama%5Bpoint%5D=44.490119%2C56.787782&panorama%5Bdirection%5D=240.649252%2C0&panorama%5Bfull%5D=true),
[by the station](https://yandex.ru/maps/?panorama%5Bpoint%5D=44.492228%2C56.788377&panorama%5Bdirection%5D=158.482152%2C0&panorama%5Bfull%5D=true),
[by the studio](https://yandex.ru/maps/?panorama%5Bpoint%5D=44.491682%2C56.788010&panorama%5Bdirection%5D=207.944867%2C0&panorama%5Bfull%5D=true)
and [on Sverdlova](https://yandex.ru/maps/?panorama%5Bpoint%5D=44.492036%2C56.788633&panorama%5Bdirection%5D=81.339773%2C0&panorama%5Bfull%5D=true).
OpenStreetMap ways 114688967, 1300871729, 137845158, 137845202, 137845200,
137845201 and 106647873 informed the footprint approximations. The model
simplifies rear elevations, street connections and areas outside the camera
coverage. Tree placement and street furniture are approximate.

Summer daylight is the comparison baseline. Season and light follow the clock
by default. Winter hides the pontoons and jets, stops water
audio, removes foliage and adds branches, frost, ice and snowfall. Lighting,
snow, petals and leaf colours are artistic seasonal variants. Tap open water
away from the bowls to see a fish jump. Three quick taps start a light show.
The hall clock and scene normally follow local
device time, including after a background tab resumes. The month selects
the season. Day length is estimated from the calendar date and latitude
of Semyonov with noon at 12:00 on the device. Weather density and drift adapt
to layout and pointer type. Hidden pages stop, and reduced motion starts
paused. The scene does not request geolocation or send these inputs anywhere.

### Places and seasons

In Semyonov, 1–9 select a place and 0 opens the whole model. Press the
same digit again to cycle through that place's views. Use [ and ] to step
through all 26 views in menu order. The garden uses 1–4 and the same brackets.
Shortcuts use physical keys so Russian and English layouts work alike.

The season menu and C / Shift+C cycle through Auto, winter, spring, summer
and autumn. Manual choices use the 15th of January, April, July or October
for daylight while retaining the clock time. Choose Auto or leave the
exhibit to resume using the device date.

### Street geometry

Street centre lines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
under ODbL. Run `python3 tools/semenov-streets.py` with Shapely 2.0.7 to
regenerate the local polygon rings. The generator joins the road surfaces
before triangulation, clips the result to the plinth and checks every mapped
centre line. The kerb, planting and drainage use the same street outline.
Kerb radii, individual trees, partial facades and the widths of access drives
are visual estimates. The cut edge intentionally omits distant blocks.

### Hidden clock

Tap the playback badge five times to reveal the clock in either exhibit.
The override controls local time of day until reset or navigation. Season selection
is independent of the clock. The garden follows the same daylight calculation.
At the pond, try 00:00, 04:04, 11:11, 12:34, 20:20 or 22:22. Tap the bronze
or double-tap the pond in different seasons. Each surprise keeps its own start time and location. Ducks keep swimming
through a fish jump, the third tap's light show and a clock event. A second
trigger of an active prop leaves its path intact. Pause freezes all paths.
Only freezing or thawing removes incompatible water or ice props.

Drag the short hand for whole hours or turn the long hand through twelve
to carry minutes in either direction. The same interaction works on the
hall and Kirova clock faces. Tap a face to open the larger dial. The time
field and arrow keys also work. All views orbit their selected target. Zoom moves
the camera towards or away from it, including in street and photo views.

Double-tap while looking at the hall entrance, park, school, fire station,
workshop or Kirova shops to reveal a local animation for ten seconds.
Switching views leaves it running at that site. Each effect has independent
audio cues, so simultaneous surprises can be heard together.
The additional scenes belong only to Semyonov. Hold the audio button to
adjust the effects independently of road and water ambience. Web Audio
generates the short effects on demand after opt-in. The four firework
phases follow the particle clock, including when playback is paused.
