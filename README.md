# SeoHQ — landing page

A dark, chrome-themed marketing landing page for a fictional SEO analytics product.
Static HTML, CSS and JavaScript. No build step, no framework, no package manager.

Open `index.html` in a browser and it runs.

---

## Contents

- [Running it](#running-it)
- [Project structure](#project-structure)
- [Design system](#design-system)
- [The interesting parts](#the-interesting-parts)
- [JavaScript modules](#javascript-modules)
- [Accessibility](#accessibility)
- [Performance](#performance)
- [Browser support](#browser-support)
- [Before you ship](#before-you-ship)
- [Verifying changes](#verifying-changes)

---

## Running it

```bash
open index.html
```

Everything works from `file://` — the only network requests are Google Fonts and, if
clicked, the footer credit link. Lenis is vendored locally rather than pulled from a CDN,
so there is no runtime dependency on anyone else's uptime.

For a local server (useful if you add anything that needs a real origin):

```bash
python3 -m http.server 8000
```

---

## Project structure

```
index.html                      markup + inline SVG defs (gradients, logo, glass filter)
styles.css                      all styling, custom-property driven
script.js                       all behaviour, one IIFE, no dependencies
assets/
  brand/
    logo-mark.svg               chrome tile with the sparkle knocked out
    wordmark-seohq.svg          "SeoHQ" — custom letterforms, not a font
    logo-lockup.svg             mark + wordmark, horizontal
    favicon.svg                 high-contrast, survives 16px
    favicon-32.png              raster fallback
    favicon-48.png              raster fallback
    apple-touch-icon.png        180px, opaque field (iOS renders alpha as black)
  video/
    seohq-bg.mp4                hero background, 1280x720, 8s seamless loop
    seohq-bg-poster.jpg         first frame — first paint + reduced-motion fallback
  vendor/
    lenis.min.js                Lenis 1.3.26, pinned
```

Source is ~88KB of HTML/CSS/JS; assets are ~992KB, almost all of it the hero video.

### Page sections

Hero → logo marquee → Features (bento) → Achievements → Pricing → Testimonials → FAQ → Footer

---

## Design system

Everything routes through custom properties in `:root`. Change the token, not the rule.

| Token | Purpose |
|---|---|
| `--bg`, `--bg-alt`, `--surface-1/2/3` | surfaces, darkest to lightest |
| `--ink`, `--ink-2/3/4` | text, brightest to dimmest |
| `--line`, `--line-strong` | hairlines |
| `--pad` | fluid page gutter, `clamp(18px, 4.6vw, 88px)` |
| `--maxw` | content cap, `1720px` |
| `--nav-h` | header height — **the full-height hero subtracts this** |
| `--ease`, `--spring` | the only two easing curves used |
| `--r-sm/md/lg/xl` | corner radii |

Type is Inter Tight (display) and Inter (body). Headings use a grey→white gradient fill
via `background-clip: text`.

**`--nav-h` must match the rendered header.** The hero height is calculated from it. If
you change the header's padding or the mobile toggle size, re-measure and update the
token or the hero will overshoot the fold.

### Breakpoints

`1024px` (nav collapses) · `900px` (hero and pricing restructure) · `720px` · `420px`

---

## The interesting parts

### Liquid glass on the pricing cards

Real refraction, not a blur. An SVG filter (`#liquidGlass` in `index.html`) uses a normal
map — R encodes horizontal surface slope, G vertical, mid-grey means flat — driving
`feDisplacementMap` to physically bend the image behind the card. It runs three times at
different scales, keeping one colour channel from each, which produces chromatic
dispersion: the rim fringes like real glass.

The filter is applied to a **static copy** of the wordmark inside each card, not as a
`backdrop-filter`. This matters enormously: `backdrop-filter` recomputes every frame the
element moves, which dropped 20% of frames while scrolling. The wordmark and the cards
scroll together, so the refraction never actually changes — rendering it once and
compositing it costs almost nothing. `script.js` aligns each copy to the real wordmark on
load, on font load, and on resize.

Cards deliberately have **no border**. The edge is a specular gradient on the top 2%,
which is what glass actually looks like.

### Hero background video

`assets/video/seohq-bg.mp4` — 8-second seamless loop of chrome sparkles. Muted (required
for autoplay), `playsinline`, with a poster frame for first paint. `script.js` pauses it
when scrolled out of view and swallows the autoplay promise rejection that iOS low-power
mode throws.

The clip is a 16:9 frame but the phone hero is portrait, so only ~29% of the frame width
is visible — the crop is centred on the large sparkle (`object-position: 72%`) so it trims
evenly rather than showing a fragment. Masking the video *is* the scrim, because the page
is near-black; the mask fades downward to keep the subhead and buttons readable.

On mobile the hero is pulled up under the header with a negative margin so the video runs
*behind* the floating nav pill. Without it, the video started at the header's bottom edge
and drew a hard line across the screen.

### Brand assets

The wordmark is **custom-drawn geometry**, not type. Every glyph is constructed from
circles and arcs (cap height 100, x-height 73, stroke 17, round terminals). This was
deliberate: converting a system font's outlines into a shipped logo is a licensing
problem, and real wordmarks are custom letterforms anyway.

The logo mark reuses the same four-point sparkle path as the hero video and the hero
badge, so the brand and the artwork are the same shape at different scales.

### Smooth scrolling

Lenis, configured with `autoRaf` and an `anchors` offset that clears the sticky header.
`scroll-behavior: smooth` is deliberately absent from `html` — it fights Lenis.

Two things to know if you touch this:

1. `lenis.stop()` puts `overflow: clip` on `<html>`, which **removes the scrollport that
   `position: sticky` depends on.** Sticky headers snap to the top of the document. The
   `html.menu-open` class pins the header while the menu is open to compensate.
2. Use **one** scroll lock. Pinning the body *and* stopping Lenis makes them fight and
   loses the scroll position.

---

## JavaScript modules

`script.js` is a single IIFE with no dependencies. Sections, in order:

| Module | What it does |
|---|---|
| Lenis smooth scroll | init, anchors, reduced-motion opt-out |
| Scroll reveal | `IntersectionObserver` adds `.in`, unobserves after |
| Hero background video | autoplay recovery, pause when off screen |
| Mobile menu | open/close, scroll lock, Escape, `inert`, resize guard |
| Testimonial carousel | scroll-snap rail, prev/next |
| Refraction alignment | positions each card's glass copy |
| Billing toggle | monthly ⇄ yearly prices via `data-` attributes |
| FAQ accordion | one panel open at a time |

Every module guards its own selectors, so removing a section from the HTML will not throw.

---

## Accessibility

- `prefers-reduced-motion` is honoured throughout: Lenis is skipped, the hero video is
  replaced by its poster frame, reveals resolve instantly, native scrolling is restored.
- The mobile menu sets `inert` when closed, traps nothing, closes on Escape, and returns
  focus to the toggle.
- The billing switch uses `role="switch"` with `aria-checked`.
- Decorative artwork is `aria-hidden` and out of the tab order.
- `:focus-visible` is styled site-wide.
- Text contrast is measured, not assumed — see below.

---

## Performance

Measured with a frame-timing harness driving real wheel events (see
[Verifying changes](#verifying-changes)). Healthy is ~16.7ms mean and 0% long frames.

| Section | Mean | Frames > 33ms |
|---|---|---|
| Features | 17.2ms | 3% |
| Pricing | 16.7ms | 0% |
| Testimonials | 16.8ms | 1% |
| Footer | 16.7ms | 0% |

Two findings worth preserving, because both are counter-intuitive:

- The film grain overlay originally used `mix-blend-mode: overlay` on a fixed,
  full-viewport layer. That forces the compositor to re-blend the entire screen every
  frame — **34% dropped frames**. Removing just the blend mode (keeping the overlay at low
  opacity) took it to 3%. Do not reintroduce it.
- `will-change` on the glass layer made things **worse**, not better (18% → 41%). Layer
  promotion is not a free win here.

---

## Browser support

Chromium and Firefox render everything. Two caveats:

- **Safari + SVG `url()` filters.** The liquid glass uses an SVG filter. Safari's support
  for these is the least certain part of the build, and `CSS.supports()` can report true
  without rendering correctly. It has only been verified in Chromium — **test on real
  Safari before shipping.**
- **`backdrop-filter`** is used on the nav pill and mobile menu. There is an `@supports`
  fallback to opaque backgrounds where it is unavailable.

Refraction is disabled below 900px — on the stacked phone layout there is almost no
backdrop to bend, so it was paying raster cost for no visible effect.

---

## Before you ship

- [ ] **Replace the testimonials.** They are labelled `Placeholder Name` and marked with an
      HTML comment. Fabricated social proof is a legal and trust problem, not a copy
      problem. Swap in real, substantiated quotes or remove the section.
- [ ] Point the `Get Started` / `Start a Free Trial` links at something real (currently `#`).
- [ ] Replace the brand and pricing with the actual product's.
- [ ] Add Open Graph / Twitter card tags — there are none yet.
- [ ] Consider stripping the unused AAC track from the hero video, which is permanently
      muted: `ffmpeg -i seohq-bg.mp4 -c:v copy -an out.mp4` saves ~136KB of 896KB.
- [ ] Self-host the fonts if you want to remove the last third-party request.
- [ ] Pin or vendor-check Lenis 1.3.26 in whatever dependency tracking you use — it was
      downloaded, so it will not auto-update.

---

## Verifying changes

This build was developed against measurements rather than screenshots, because several
bugs were invisible by eye. If you change the glass, the hero, or the scrolling, re-run
the relevant check.

**Frame timing** — paste into the page, drive with real wheel events, report mean, p95 and
the share of frames over 33ms:

```js
window.__f = []; let l = performance.now();
const t = n => { window.__f.push(n - l); l = n; requestAnimationFrame(t); };
requestAnimationFrame(t);
```

**Text contrast over glass or video** — hide the text, screenshot, sample the true
backdrop at the 90th percentile (worst case), and compute the WCAG ratio. Sample several
video frames and take the lowest. Small text needs 4.5:1, large text 3.0:1.

**Refraction is real** — put a striped pattern behind the glass. The stripe period should
stretch at the rim and stay unchanged in the centre. Uniform change means you only
blurred it.

**Anything scroll-dependent** — test at a **non-zero** scroll offset. A broken sticky
header is pixel-identical to a working one at scroll 0, which is exactly how the
disappearing menu button shipped in the first place.

---

## Credits

Site by [Luminous Digital Visions](https://luminousdigitalvisions.com).

Lenis is MIT licensed. Inter and Inter Tight are SIL Open Font License. The wordmark,
logo mark and favicons are original artwork with no font licensing attached.
