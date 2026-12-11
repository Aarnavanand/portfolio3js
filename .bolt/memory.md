# Project memory

## Product intent & audience

- Next.js portfolio site built as a scroll-driven 3D "story" with chaptered sections: Hero, About, Skills, Projects, Experience, Contact.
- Contact section has a working form (send/validation exist and must not be changed); "Let's talk" button scrolls to the form.

## Brand personality & voice

- Space/cosmos narrative; palette locked: base `#0b0b1a`, purple + cyan accents. Existing UI look is kept.
- Tone implied by "Transmission" concept: signal-into-space storytelling; success copy "Message sent. I'll reply soon."

## Visual design & UX direction

- Single shared sun light direction for the whole scene; soft terminators; shadow side dark, not flat gray.
- Stars: 3 layers (far/mid/near), size + color-temperature variation (blue-white→warm orange), shader-only opacity twinkle, few-pixel mouse parallax on desktop, faint low-opacity Milky Way skybox. Space stays mostly dark.
- Planets with real 2K textures: Earth (day + clouds rotating faster + night lights + Fresnel blue atmosphere — only obvious atmosphere), Moon (color + normal, no atmosphere), Jupiter (banded, slow rotation, only ring), Mars (color + bump, at most faint atmosphere). Placement: Earth→Experience, Moon→About, Jupiter→Projects, Mars→distant in Skills/Contact. No planet overlaps UI text; distant planets smaller/dimmer; parallax depth.
- Asteroid field: InstancedMesh rocks (40–80 desktop, 20 mobile), 2–3 variants, slow tumbling, Skills scatter phase, fade out at chapter end.
- Models (license-clean, /public/models, Draco + WebP via gltf-transform, <1.5MB each, <6MB total): Hero distant satellite, About lunar orbiter, Skills asteroids, Projects Jupiter+Juno, Experience Earth+ISS (no orbit lines anywhere), Contact Voyager 1 + arriving/waving astronaut. PBR materials (metal, gold foil, solar panels), shared sun, slow rotation, few drift keyframes via CameraRig (not camera tweens). Chapter-gated loading (dynamic import + useGLTF.preload next chapter), Suspense, no layout shift. Mobile: only hero satellite, Earth+ISS, Voyager. Reduced motion: static models. Failed model load → chapter still works. `/data/credits.ts` rendered in footer credits (keep astronaut credit).
- Contact "Transmission" panel: border draw (4 edges, scaleX/Y, 0.8s power3.inOut), cyan→purple scan-line reveal with clip-path inset (no blur), headline glyph decode 0.9s (aria-label real text, aria-hidden spans), field label rise 8px stagger 0.05 + accent lines scaleX origin-left, button ring pulse once, ambient signal ring from "Let's talk" every 6s (paused off-screen / reduced motion). Magnetic buttons desktop-only (quickTo 0.4s power3, 60px radius, max 10px, label 40% extra, press 0.98). Send pending: "Transmitting…" + thin progress bar. Success: ring pulse + expanding 3D ring from Voyager antenna + 600ms warp pulse + self-drawing checkmark. Error: 6px double shake (translateX 300ms) + error text slide-in.
- Prefer continuous full-viewport background layers; no boxed/rectangular tints or seams behind hero or section content.

## Decisions, constraints & rationale

- Performance targets: dpr [1,1.5] desktop / 1 mobile; pause rendering and hide scene groups for inactive chapters; no long tasks >50ms while scrolling; Lighthouse mobile 80+ in story mode; 3 full scroll passes memory check.
- Step 0 audit (read-only, done): Contact reveal exists but is bypassed by three shortcuts — `arrivedMidOrAtEnd` (ContactSection.tsx:122, fires on any load near bottom since Contact is last), `ensureVisibleAtPageEnd` scroll listener (:98,176), and chapter-progress ≥0.6 trigger (:119). Plus a competing blur-based trigger in ScrollChoreography.tsx:84–102 (blur is banned; reverses/hides on scroll-up). Step 4 replaces this block with the Transmission design.
- Rings/glows to remove: Moon torus ring (:526) + Moon atmosphere (:530); astronaut ring (:689); per-planet atmosphere (:896, must be Earth-only/faint Mars). Bug found: Earth has a Saturn-texture ring (:1148) while Jupiter (the only planet allowed a ring) has none.
- CSS fake-3D to replace: `.experience-planet` + atmosphere (ExperienceSection.tsx:435), `.orbit`/`.orbit-core` divs (ProjectsSection.tsx:85), `.contact-glow` (ContactSection.tsx:254), `.space-canvas::before/::after` + CSS star dots (globals.css:59,73,179). Keep: Skills galaxy-core tints, card hover tilt, About/Skills constellation lines.
- Assets already on disk: all Step 2 textures (earth day/clouds/normal/roughness, jupiter, mars, moon color/displacement, saturn ring, milky way); astronaut GLB 443KB with Wave clip; unused Quaternius rocks reusable for asteroid field; Draco decoders present. Spacecraft slots (satellite, ISS, Juno, Voyager) need new models.
- Moon planet currently derives normal/roughness from a CPU per-pixel 512×512 procedural loop — long-task risk; replace with real maps.
- Guarantees for animations: hidden states set by JS only (no-JS/Quick-view shows content); skip animation only when trigger start genuinely already passed (arrival via nav jump/reload applies final state instantly — do NOT treat "last chapter" as "at end"); 2s safety net forces final state; panel+footer fit one viewport, no internal scrollbars; no filter/blur animations.
- Debug: `?debug=contact` dev panel with phase states + Replay; report timings at 0.3s/0.9s/1.6s + final state + debug output.

## Open questions & assumptions

- Assumed the audit's trigger-bypass findings (static analysis, no live scroll capture) are accurate.
- Model sourcing pending: exact download picks per slot (NASA 3D Resources / Quaternius / Poly Pizza CC0) and final file names not yet chosen.
- Whether other sections besides hero had boxed tints was never confirmed by the user; audit found gradient tint layers to fold into the real scene.
- Wave behavior fallback chain (clip → skeleton arm raise → head tilt) assumes the astronaut GLB's Wave clip works; not yet verified live.