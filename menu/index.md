# Shot menu (40 local shots)

Source library revision: `bdd94be16d60fa8f` · generated 2026-11-23

Pick shots by `key`. For AI auto-matching, read `menu/director-index.json` first, then run `node menu/pick.mjs <keys...>`.
Never re-time or re-ease a shot: swap images/text/colors inside the tsx copy, keep duration, easing, stagger, hold.

| key | role | energy | asset | sec | frames | card | tsx |
|---|---|---|---|---|---|---|---|
| `SVG-photo-wall` | opening | high | mixed | 7.5s | 225 | SVG-photo-wall | `SvgPhotoWall.tsx` |
| `photo-wall` | opening | high | image-set | 8.33s | 250 | photo-wall | `PhotoWall.tsx` |
| `SVG-Fly-in` | entrance | high | mixed | 10s | 300 | SVG-Fly-in | `SvgFlyIn.tsx` |
| `100k` | data | high | mixed | 11.2s | 336 | 100k | `100k.tsx` |
| `basic-3d-scene` | camera | medium | image-set | 7.5s | 225 | basic-3d-scene | `Basic3DScene.tsx` |
| `bullet-time-freeze-orbit` | data | high | data | 5.67s | 170 | tension-camera-moves | `BulletTimeFreezeOrbit.tsx` |
| `crash-zoom-punch` | camera | peak | image | 4.4s | 132 | crash-zoom-punch | `CrashZoomReal.tsx` |
| `cursor-flyover` | ui | medium | page | 8s | 240 | cursor-flyover | `CursorFlyover.tsx` |
| `exploded-view` | camera | high | page | 5.67s | 170 | space-camera-moves | `ExplodedView.tsx` |
| `graze-face-tour` | camera | high | page | 5s | 150 | graze-face-tour | `GrazeFaceTour.tsx` |
| `multiplane` | camera | medium | image-set | 5.5s | 165 | depth-layer-moves | `MultiplaneReal.tsx` |
| `steep-tilt-glide` | camera | high | page | 4s | 120 | steep-tilt-glide | `SteepTiltGlide.tsx` |
| `tilt-reveal` | camera | high | page | 4s | 120 | overhead-camera-moves | `TiltReveal.tsx` |
| `oscilloscope-stream` | data | high | data | 5.5s | 165 | chart-live-moves | `OscilloscopeStreamV2.tsx` |
| `glow-orb-ambient` | ambient | high | ambient | 5.67s | 170 | glow-flyline-moves | `GlowOrbAmbient.tsx` |
| `hit-counter` | emphasis | peak | text | 5.87s | 176 | impact-feedback | `HitCounter.tsx` |
| `panel-to-canvas` | ui | medium | mixed | 5s | 150 | canvas-materialize-moves | `PanelToCanvasMaterialize.tsx` |
| `type-and-filter` | ui | high | page | 2.43s | 73 | type-and-filter | `TypeAndFilter.tsx` |
| `dataviz-landscape-open` | opening | low | data | 6s | 180 | dataviz-landscape-open | `DatavizLandscapeOpen.tsx` |
| `orbit-ring-title-open` | opening | medium | image-set | 5s | 150 | orbit-ring-title-open | `OrbitRingTitleOpen.tsx` |
| `beat-step-list-theme-cycle` | typography | high | text | 4.67s | 140 | beat-step-list-theme-cycle | `BeatStepListThemeCycle.tsx` |
| `freeze-annotate` | emphasis | high | image | 5.27s | 158 | speed-ramp-freeze | `FreezeAnnotateReal.tsx` |
| `paparazzi-flash` | emphasis | high | image | 4.67s | 140 | beat-cut-moves | `PaparazziFlash.tsx` |
| `card-flip-reveal` | transition | high | image-set | 5s | 150 | card-flip-reveal | `CardFlipReveal.tsx` |
| `card-flock-tumble` | transition | peak | image-set | 4.5s | 135 | card-flock-tumble | `CardFlockTumble.tsx` |
| `circle-match-iris` | transition | high | image | 5.5s | 165 | circle-match-iris | `CircleMatchIris.tsx` |
| `letterform-zoom` | transition | medium | mixed | 5s | 150 | transition-travel | `LetterformZoom.tsx` |
| `line-carry-transition` | transition | medium | image | 6.33s | 190 | line-carry-transition | `LineCarryTransition.tsx` |
| `flying-words` | typography | high | text | 6s | 180 | flying-words | `FlyingWords.tsx` |
| `bezier-source-converge-merge` | data | high | icons | 5.6s | 168 | bezier-source-converge-merge | `BezierSourceConvergeMerge.tsx` |
| `card-stack` | entrance | high | image-set | 5s | 150 | card-stack | `CardStack.tsx` |
| `carousel-3d` | entrance | medium | image-set | 5.6s | 168 | carousel-3d | `Carousel3D.tsx` |
| `cloner-depth-echo` | entrance | medium | image | 4.6s | 138 | cloner-depth-echo | `ClonerDepthEcho.tsx` |
| `deck-deal-flyin` | entrance | high | image-set | 5s | 150 | deck-deal-flyin | `DeckDealFlyin.tsx` |
| `doc-park-left-pill-deal` | ui | low | page | 5.8s | 174 | doc-park-left-pill-deal | `DocParkLeftPillDeal.tsx` |
| `draw-svg-trace` | entrance | medium | icons | 4.4s | 132 | draw-svg-trace | `DrawSvgTrace.tsx` |
| `integration-hub-map` | entrance | high | icons | 5s | 150 | integration-hub-map | `IntegrationHubMap.tsx` |
| `neon-frame-forerun` | entrance | high | page | 4.67s | 140 | neon-frame-forerun | `NeonFrameForerun.tsx` |
| `neon-frame-orbit-drop` | entrance | high | page | 4.67s | 140 | neon-frame-orbit-drop | `NeonFrameForerunOrbit.tsx` |
| `page-waterfall-wall` | entrance | medium | image-set | 5s | 150 | page-waterfall-wall | `PageWaterfallWall.tsx` |
