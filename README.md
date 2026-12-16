<img src="assets/icon.svg" width="64" height="64" alt="">

# Bogd apartment

Created in [T3 Code](https://t3.codes).

A complete, bilingual Mongolian/English residential development website built with Next.js App Router, TypeScript, Tailwind CSS, and Lucide, with an interactive exterior built in Three.js, React Three Fiber, and Drei. Fonts and all nine supplied project images are served locally. No database or backend service is required.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a production server:

```sh
npm run build
npm run start
```

Set `NEXT_PUBLIC_SITE_URL` to the actual public HTTPS origin before building for deployment so social sharing metadata resolves to the production domain. `.env.example` documents this setting.

## Content and assets

- Project facts, apartment definitions, original image references, and contact links: `src/lib/project.ts`.
- Original, unmodified ZIP images: `public/images/bogd/`.
- All sections and translations: `src/components/bogd-website.tsx`.
- Responsive visual system and reduced-motion behavior: `src/app/globals.css`.
- The site uses the Mongolian room counts printed on the supplied plans: `2 өрөө` and `3 өрөө` (translated as two-room and three-room apartments, rather than inventing additional bedrooms).
- Planned handover remains 2027's second quarter, expressed in Mongolian without the `Q2` abbreviation. Travel times are promotional estimates.
- The project gallery and the payment, travel-time, map-location, and handover footnotes were removed at the user's request. The original promotional poster is preserved in `public/images/bogd/`.
- The Google map is a search for the supplied neighbourhood landmarks, with a direct Google Maps search link. It does not assert an exact project pin or invented coordinates.
- Navigation and page order: Home → The project → Floor plans → Location → Payment → Contact. The separate project-information section, English luxury tagline, and small `B.` editorial note were removed at the user's request.

## Interactive exterior

The viewer replaces the original **left-hand project image in place**. It inherits the original image's desktop/tablet/mobile aspect ratios and does not change the right-hand project description or apartment layouts.

- `src/components/exterior/model.ts`: complete procedural geometry for two staggered 16-floor blocks, all four elevations, balconies, glazing and frames, entrance canopies, finished flat roofs, landscaped grounds, walkways, parking, vehicles, trees, and outdoor lights.
- `src/components/exterior/exterior-scene.tsx`: instanced GPU batches, local procedural material textures, daylight, reflections, mountain geometry, and OrbitControls. No external model, image panorama, HDR download, or remote texture is required.
- `src/components/exterior/building-viewer.tsx`: lazy-loading boundary, original-image loading screen/fallback, actual loading stages, six camera presets including reset, zoom controls, keyboard controls, conceptual-model information, and WebGL loss/retry handling.
- `src/components/exterior/viewer.css`: controls scoped entirely to the existing image slot.

Drag to orbit freely; right-drag or use two fingers to pan; use the wheel, pinch, or buttons to zoom. Keyboard focus on the viewer supports arrow keys, `+`/`-`, and `Home`. View changes interpolate around the building and respect reduced-motion preferences. Rendering uses demand frames and pauses outside the viewport. The WebGL engine is loaded only when the image area approaches the viewport; the original supplied image remains available via the image toggle and original-image lightbox.

This is a **conceptual exterior reconstruction from a single reference render**. Unseen elevations, roof details, site dimensions, parking arrangements, vehicles, and landscaping are creative interpretations and are not approved construction specifications. This distinction is also available from the viewer's information button. The project facts and all seven supplied floorplan images remain unchanged.

## Floor selector and apartment explorer

The existing model now has **32 independent raycast regions**: floors 1–16 in each of blocks A and B. These use the same dimensions as the existing geometry; the facade meshes are not rebuilt. Hover adds a champagne outline and tint to one floor. A click or tap locks that selection and moves the existing orbit camera closer to the floor. Dragging, panning, and multi-touch gestures do not select floors.

The right-hand project description becomes a floor-information panel while a floor is selected, and returns on reset. The original viewer position and dimensions stay unchanged. On mobile the panel appears below the image. Each block remembers its selected floor independently; the full-building action clears both. The block picker and native floor selector also support keyboard and precise touch selection.

- `src/lib/building.ts`: block identifiers, the existing model dimensions, floor numbers, and shared floor bounds.
- `src/lib/floor-allocations.ts`: **the configuration point for future verified block/floor layout assignments**. `VERIFIED_FLOOR_ALLOCATIONS` is deliberately empty for both blocks. A future entry needs `verified: true`, `layoutIds`, and a `source` reference. Only add entries from verified project documents. Existing catalogue IDs such as `A01` and `B01` identify layouts; their prefixes do **not** allocate them to building blocks.
- Without an allocation entry, every floor shows the seven existing plans under **“Төслийн план сонголтууд”**, explicitly identified as unverified for that floor. This is not a claim that those apartments are located or available there. Verified layout distribution likewise does not imply sales availability.
- Selecting a plan opens the existing large image/detail modal with the original area, room count, image aspect ratio, zoom, and original-image download. No interior 3D assets or further verified room-layout data were supplied, so no additional apartment 3D mode or invented room specifications are shown.
- `src/components/exterior/floor-interactions.tsx`: invisible raycast proxies, gesture discrimination, and animated single-floor highlights. The proxies have no visible material and do not add facade draw calls; repeated architecture remains instanced.
- `src/components/exterior/use-floor-explorer.ts` and `floor-information-panel.tsx`: per-block state and the responsive information panel.

### Source image discrepancies

The website follows the **areas and room counts printed inside the images**, as confirmed by the user. Visual inspection found three filename conflicts inside the original ZIP. Card images, apartment details, lightboxes, and original-image download links all use the corrected mapping. The original files and filenames remain unchanged:

| Original filename | Area in the brief / filename | Area printed in the image |
| --- | --- | --- |
| `04-floorplan-45-47m2-2room.webp` | 45.47 m², 2 rooms | 51.21 m², 2 rooms |
| `05-floorplan-51-21m2-2room.webp` | 51.21 m², 2 rooms | 81.28 m², 3 rooms |
| `08-floorplan-81-28m2-3room.webp` | 81.28 m², 3 rooms | 45.47 m², 2 rooms |

The promotional poster prints an older handover period and is no longer displayed on the site. The current planned handover is **the second quarter of 2027**.

## Contact

Visitors can reach the sales office through the three click-to-call numbers and the supplied Facebook link. The enquiry form and information-request buttons were removed at the user's request.

## Validation

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

The end-to-end suite starts its own production server on port **4317**, avoiding development servers from other local projects. It runs on desktop and mobile and checks all nine image URLs, apartment mappings and filters, modal zoom and keyboard controls, focus restoration, bilingual navigation and section order, phone links, overflow at widths from 320 to 1920 pixels, image loading, motion preferences, and serious/critical WCAG accessibility issues. External map requests are isolated from the local test results.

`tests/exterior.spec.ts` additionally checks the actual WebGL render and camera positions for all four facades and the roof, 360° mouse/touch orbit, mobile pinch, wheel/button zoom, keyboard tilt/reset, animated transitions, preserved image-slot dimensions, original-image access, unsupported WebGL, context loss, and retry. Software WebGL is enabled for headless Chromium; production uses the visitor's available WebGL2 renderer.

`tests/floor-explorer.spec.ts` raycasts all 32 floors on desktop, selects all 16 floors in both blocks on desktop/mobile, checks independent block selections and honest allocation labels, opens all seven original plans, and verifies locked selection, tap-to-toggle, reset, and drag without accidental selection.
