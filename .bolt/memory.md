# Project memory

## Product intent & audience

- Next.js app with a space-themed hero section; exact product purpose not yet stated.

## Brand personality & voice

- Not yet established beyond the space/cosmos visual theme.

## Visual design & UX direction

- Global background: space-themed texture/grain applied viewport-wide.
- Hero uses subtle texture/grain but must not have its own tinted backdrop confined to the centered content width — boxed tonal boundaries are unwanted.
- Prefer continuous, edge-to-edge background layers in hero; avoid radial or contained backdrops behind hero copy that create visible rectangular seams.

## Decisions, constraints & rationale

- Removed the hero's own dark radial backdrop that painted only inside the content width and produced a visible rectangular shade difference against the page background.
- Grain/texture layer extended to full viewport so no layer edge can form a box; hero tint made transparent. Verified via passing production build.

## Open questions & assumptions

- Assumed the shade diff complaint referred only to the hero backdrop, not other sections; user hasn't confirmed other boxed tints elsewhere.
- Branding (name, palette beyond space theme) still unknown.