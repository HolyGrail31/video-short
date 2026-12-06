# Shot menu (56 local shots)

Source library revision: `bdd94be16d60fa8f` · generated 2026-12-06

Pick shots by `key`. For AI auto-matching, read `menu/director-index.json` first, then run `node menu/pick.mjs <keys...>`.
Never re-time or re-ease a shot: swap images/text/colors inside the tsx copy, keep duration, easing, stagger, hold.

| key | adapted | role | energy | asset | min_imgs | sec | frames | card | tsx |
|---|---|---|---|---|---:|---:|---:|---|---|
| `SVG-photo-wall` | yes | opening | high | mixed | 5 | 7.5s | 225 | SVG-photo-wall | `SvgPhotoWall.tsx` |
| `photo-wall` | yes | opening | high | image-set | 5 | 8.33s | 250 | photo-wall | `PhotoWall.tsx` |
| `SVG-Fly-in` | yes | entrance | high | mixed | 5 | 10s | 300 | SVG-Fly-in | `SvgFlyIn.tsx` |
| `100k` | yes | data | high | mixed | 3 | 11.2s | 336 | 100k | `100k.tsx` |
| `basic-3d-scene` | yes | camera | medium | image-set | 3 | 7.5s | 225 | basic-3d-scene | `Basic3DScene.tsx` |
| `bullet-time-freeze-orbit` | yes | data | high | data | 1 | 5.67s | 170 | tension-camera-moves | `BulletTimeFreezeOrbit.tsx` |
| `crash-zoom-punch` | yes | camera | peak | image | 1 | 4.4s | 132 | crash-zoom-punch | `CrashZoomReal.tsx` |
| `cursor-flyover` | yes | ui | medium | page | 1 | 8s | 240 | cursor-flyover | `CursorFlyover.tsx` |
| `Endless-Zoom` | yes | camera | high | image-set | 2 | 8s | 240 | Endless-Zoom | `EndlessZoom.tsx` |
| `exploded-view` | yes | camera | high | page | 1 | 5.67s | 170 | space-camera-moves | `ExplodedView.tsx` |
| `Gallery-Journey` | yes | camera | high | image-set | 1 | 8s | 240 | Gallery-Journey | `GalleryJourney.tsx` |
| `graze-face-tour` | yes | camera | high | page | 3 | 5s | 150 | graze-face-tour | `GrazeFaceTour.tsx` |
| `multiplane` | yes | camera | medium | image-set | 4 | 5.5s | 165 | depth-layer-moves | `MultiplaneReal.tsx` |
| `steep-tilt-glide` | yes | camera | high | page | 1 | 4s | 120 | steep-tilt-glide | `SteepTiltGlide.tsx` |
| `terminal-3d` | yes | camera | medium | unspecified | 0 | 8.2s | 246 | terminal-3d | `Terminal3D.tsx` |
| `tilt-reveal` | yes | camera | high | page | 1 | 4s | 120 | overhead-camera-moves | `TiltReveal.tsx` |
| `oscilloscope-stream` | yes | data | high | data | 1 | 5.5s | 165 | chart-live-moves | `OscilloscopeStreamV2.tsx` |
| `Wall-Metrics` | yes | data | high | mixed | 1 | 7.6s | 228 | Wall-Metrics | `wall-metrics.tsx` |
| `glow-orb-ambient` | yes | ambient | high | ambient | 0 | 5.67s | 170 | glow-flyline-moves | `GlowOrbAmbient.tsx` |
| `hit-counter` | yes | emphasis | peak | text | 3 | 5.87s | 176 | impact-feedback | `HitCounter.tsx` |
| `misregistration-hit` | yes | emphasis | high | text | 0 | 4s | 120 | riso-print-hits | `RisoMisregistrationHit.tsx` |
| `scanline-assemble-flyin` | yes | entrance | high | image | 1 | 5.2s | 156 | scanline-assemble-flyin | `ScanlineAssembleFlyin.tsx` |
| `Brand-Kit` | yes | ui | high | mixed | 1 | 7.8s | 234 | Brand-Kit | `BrandKit.tsx` |
| `panel-to-canvas` | yes | ui | medium | mixed | 3 | 5s | 150 | canvas-materialize-moves | `PanelToCanvasMaterialize.tsx` |
| `Reference-Picker` | yes | ui | high | image-set | 1 | 8s | 240 | Reference-Picker | `Reference-Picker.tsx` |
| `type-and-filter` | yes | ui | high | page | 2 | 2.43s | 73 | type-and-filter | `TypeAndFilter.tsx` |
| `voice-waveform-live` | yes | ui | medium | unspecified | 0 | 5.73s | 172 | voice-waveform-live | `VoiceWaveformLive.tsx` |
| `dataviz-landscape-open` | yes | opening | low | data | 1 | 6s | 180 | dataviz-landscape-open | `DatavizLandscapeOpen.tsx` |
| `magician-card-flourish` | yes | opening | high | image | 1 | 5.2s | 156 | magician-card-flourish | `MagicianCardFlourish.tsx` |
| `orbit-ring-title-open` | yes | opening | medium | image-set | 8 | 5s | 150 | orbit-ring-title-open | `OrbitRingTitleOpen.tsx` |
| `Photo-Letters` | yes | opening | high | image-set | 1 | 8s | 240 | Photo-Letters | `Photo-Letters.tsx` |
| `spotlight-hero-card` | yes | opening | high | image | 1 | 5.73s | 172 | spotlight-hero-card | `SpotlightHeroCard.tsx` |
| `freeze-annotate` | yes | emphasis | high | image | 3 | 5.27s | 158 | speed-ramp-freeze | `FreezeAnnotateReal.tsx` |
| `paparazzi-flash` | yes | emphasis | high | image | 1 | 4.67s | 140 | beat-cut-moves | `PaparazziFlash.tsx` |
| `card-flip-reveal` | yes | transition | high | image-set | 3 | 5s | 150 | card-flip-reveal | `CardFlipReveal.tsx` |
| `card-flock-tumble` | yes | transition | peak | image-set | 3 | 4.5s | 135 | card-flock-tumble | `CardFlockTumble.tsx` |
| `circle-match-iris` | yes | transition | high | image | 2 | 5.5s | 165 | circle-match-iris | `CircleMatchIris.tsx` |
| `letterform-zoom` | yes | transition | medium | mixed | 1 | 5s | 150 | transition-travel | `LetterformZoom.tsx` |
| `line-carry-transition` | yes | transition | medium | image | 2 | 6.33s | 190 | line-carry-transition | `LineCarryTransition.tsx` |
| `flying-words` | yes | typography | high | text | 0 | 6s | 180 | flying-words | `FlyingWords.tsx` |
| `title-demote-to-label` | yes | typography | low | unspecified | 0 | 8.2s | 246 | title-demote-to-label | `TitleDemoteToLabel.tsx` |
| `word-relay-filmstrip` | yes | typography | low | unspecified | 0 | 6s | 180 | word-relay-filmstrip | `WordRelayFilmstrip.tsx` |
| `bezier-source-converge-merge` | yes | data | high | icons | 4 | 5.6s | 168 | bezier-source-converge-merge | `BezierSourceConvergeMerge.tsx` |
| `card-stack` | yes | entrance | high | image-set | 9 | 5s | 150 | card-stack | `CardStack.tsx` |
| `carousel-3d` | yes | entrance | medium | image-set | 8 | 5.6s | 168 | carousel-3d | `Carousel3D.tsx` |
| `cloner-depth-echo` | yes | entrance | medium | image | 1 | 4.6s | 138 | cloner-depth-echo | `ClonerDepthEcho.tsx` |
| `deck-deal-flyin` | yes | entrance | high | image-set | 6 | 5s | 150 | deck-deal-flyin | `DeckDealFlyin.tsx` |
| `doc-park-left-pill-deal` | yes | ui | low | page | 1 | 5.8s | 174 | doc-park-left-pill-deal | `DocParkLeftPillDeal.tsx` |
| `draw-svg-trace` | yes | entrance | medium | icons | 0 | 4.4s | 132 | draw-svg-trace | `DrawSvgTrace.tsx` |
| `integration-hub-map` | yes | entrance | high | icons | 4 | 5s | 150 | integration-hub-map | `IntegrationHubMap.tsx` |
| `list-reveal` | yes | entrance | low | text | 0 | 4s | 120 | list-reveal | `ListReveal.tsx` |
| `neon-frame-forerun` | yes | entrance | high | page | 1 | 4.67s | 140 | neon-frame-forerun | `NeonFrameForerun.tsx` |
| `neon-frame-orbit-drop` | yes | entrance | high | page | 1 | 4.67s | 140 | neon-frame-orbit-drop | `NeonFrameForerunOrbit.tsx` |
| `page-waterfall-wall` | yes | entrance | medium | image-set | 10 | 5s | 150 | page-waterfall-wall | `PageWaterfallWall.tsx` |
| `Photo-Folders` | yes | entrance | high | image-set | 3 | 8.4s | 252 | Photo-Folders | `PhotoFolders.tsx` |
| `product-card-progressive-assemble` | yes | entrance | medium | image | 1 | 5.73s | 172 | product-card-progressive-assemble | `ProductCardProgressiveAssemble.tsx` |
