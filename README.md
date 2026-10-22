# HSM Anatomy Explainer

A code-driven, anatomy-style motion explainer of a **hardware security module (HSM)**. It runs 34 seconds at 30 fps, which is 1,020 frames indexed 0 to 1019. Every frame is a pure function of its index, so playback, scrubbing, PNG export, and WebM capture all render identical frames.

**Live preview:** https://mizcausevic-dev.github.io/hsm-anatomy-explainer/canvas/

![Hero](public/images/hero-Cursor.png)

## What it shows

| Frames | Time | Chapter | Mechanism |
|---|---|---|---|
| 0–149 | 0–5 s | Reveal boundary | Full assembly, boundary trace, three-quarter push toward the active region |
| 150–299 | 5–10 s | Generate key | Sectional close-up: entropy source, DRBG, cryptographic processor, protected key storage |
| 300–509 | 10–17 s | Authorize request | Request and credential (cyan input), policy decision (violet control), gate actuation (gold) |
| 510–749 | 17–25 s | Sign internally | Key moves only between internal parts; signature exits; qualitative signing inset |
| 750–1019 | 25–34 s | Verify and audit | External verification, refused export of a non-exportable key, audit read-out, limits panel |

A **boundary ledger** counts every item that crosses the cryptographic boundary. Private-key material out stays at 0 throughout. That is the information-flow equivalent of the brief's accounting requirement.

## Factual basis and scope

- Mechanism reference: [NIST CSRC Glossary, "hardware security module (HSM)"](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm). It quotes NIST SP 800-57 Part 2 Rev. 1: *"A physical computing device that safeguards and manages cryptographic keys and provides cryptographic processing. An HSM is or contains a cryptographic module."*
- The component layout is a **labeled conceptual schematic**, not a product geometry or vendor design. No dimensions, materials, latencies, throughput, or certifications are claimed.
- **Non-exportability is shown as an explicit, selected key configuration**, not as a universal property of HSMs.
- Insets are mathematical diagrams. The entropy waveform is illustrative, not a measured trace.
- The camera moves, palette, cutaways, and timing are original illustrative choices. They are not experimentally validated observations.
- On-screen labels flag scale and time: "Not to scale", "Time not to scale", "Section view".

## Color semantics

| Color | Meaning |
|---|---|
| `#00E5FF` cyan | transport / signal (inputs and outputs) |
| `#FFD166` gold | energy / actuation |
| `#9D4EDD` violet | control / state (policy, audit events) |
| `#E8EEF7` bone | key material |
| `#344257` | neutral physical material |
| `#0B1019` | stage |

The colors are explanatory overlays, not literal emission.

## Run locally

```bash
npm install
npm run dev        # http://127.0.0.1:47231
```

Controls: **Space** play/pause, **← / →** step one frame, **Shift + ← / →** step one second, **Home / End** jump to the first or last frame. Chapter buttons jump to each section.

URL parameters:

- `?frame=372` opens paused on a specific frame.
- `?clean=1&frame=372` renders the bare canvas, for stills.
- `?hero=1` renders the article hero composition.

## Export

- **Save frame (PNG):** a lossless 1920×1080 still of the current frame.
- **Record WebM (real time):** renders frames 0 to 1019 in order, paced at 30 fps, using `MediaRecorder`. Frame timing depends on the device, so use PNG stills when you need exact frames.
- **`npm run stills`:** headless Chrome renders the hero and chapter stills into `public/images/` (it needs a dev or preview server running).

## Deploy (GitHub Pages)

```bash
git remote add github https://github.com/mizcausevic-dev/hsm-anatomy-explainer.git
npm run deploy     # builds and commits dist/ into gh-pages:/canvas (PAGES_DIR overrides)
```

`vite.config.ts` uses `base: './'`, so the build works from any sub-path.

## Structure

```
src/timeline.ts   chapters, captions, easing, frame/timecode helpers
src/scene.ts      3D projection, components, routes, packets, labels, insets, ledger, HUD
src/hero.ts       article hero composition
src/main.ts       player: playback clock, scrubber, chapters, PNG/WebM export
article/          Medium article (images live in public/images, served by Pages)
```

No runtime third-party requests: fonts (Space Grotesk, JetBrains Mono) are bundled via `@fontsource`.

## Reuse in other verticals

The renderer is generic: boxes, routes, timed packets, a camera keyframe track, and a ledger. Changing `BOXES`, `ROUTES`, `buildPackets()`, and `CAPTIONS` re-targets it to other mechanisms. Examples include a payment-tokenization vault, a TPM measured-boot chain, a KMS envelope-encryption flow, or a non-security subject such as a pump or valve train, where gold carries energy and cyan carries flow.
