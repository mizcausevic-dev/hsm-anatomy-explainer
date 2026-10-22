# Hardware Security Module (HSM) — 34s Frame-Locked Anatomy Explainer

![Hardware Security Module (HSM) Hero Diagram](./public/hero-hsm-anatomy.png)

A deterministic, code-driven **34-second (30 fps, 1,020 frames indexed `0–1019`)** technical anatomy explainer of a **Hardware Security Module (HSM)**. Built for the Cybersecurity vertical and grounded in the [NIST CSRC HSM definition](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm).

## Key Specifications

- **Duration & Frame Lock:** 34.00 seconds · 30 fps · 1,020 frames (`0` to `1019`)
- **Explanatory Visual Direction:**
  - Stage Background: `#0B1019`
  - Physical Neutral Material: `#344257`
  - Primary Signal / Transport Overlay: `#00E5FF` (Cyan)
  - Energy / Actuation Overlay: `#FFD166` (Gold)
  - Control / Policy State Overlay: `#9D4EDD` (Violet)
  - *Note: Colors are explanatory overlays illustrating mechanism causality, not literal optical emission.*
- **Selected Technical Configuration:** Private key non-exportability (`CKA_EXTRACTABLE = FALSE`) is modeled as an explicit selected configuration and can be toggled interactively.

## Camera & Timing Breakdown

| Phase | Frames | Time (s) | Camera & Mechanism Focus |
| :--- | :--- | :--- | :--- |
| **01 · Reveal Boundary** | `0–149` | `0–5s` | Full assembly establish, then measured three-quarter push toward the tamper-responsive perimeter. |
| **02 · Generate Key** | `150–299` | `5–10s` | Sectional close-up isolating the physical TRNG entropy source, continuous health test, DRBG, and Internal Key Slot #04 (`CKA_EXTRACTABLE = FALSE`). |
| **03 · Authorize Request** | `300–509` | `10–17s` | Causal pathway tracking from host digest ingress (`#00E5FF`) and M-of-N operator quorum tokens (`#9D4EDD`) through the Policy Gate. |
| **04 · Sign Internally** | `510–749` | `17–25s` | Internal-only key bus transfer to the side-channel-masked Cryptographic ALU, fresh ephemeral nonce `k` generation, immediate post-op `Zeroize(k)`, and signature tuple `(r, s)` egress with qualitative mathematical inset. |
| **05 · Verify & Audit** | `750–1019` | `25–34s` | Pull back to stable full-system overview; external public verification (`Verify(K_pub, H(m), (r,s)) == TRUE`), hash-chained audit log commit, and visible thermal/latency/host-intent limits. |

## Included Artifacts

- **Interactive Web Application (`src/`)**: Frame-accurate scrubber (`0–1019`), 30 fps playback engine, 5 phase quick-jump selectors, interactive subsystem node inspector, cutaway shield toggle, `CKA_EXTRACTABLE` configuration toggle, qualitative normalized telemetry traces, and single-frame SVG exporter.
- **Hero Schematic Image**: `public/hero-hsm-anatomy.svg` and `public/hero-hsm-anatomy.png` (`1200×630`).
- **Full SEO/GEO/AEO Medium Article**: `MEDIUM-Article-Cursor.md` (and rendered interactively in the **Medium Article + Hero Image** tab inside the app).
- **7-Theme Architecture & Strategy Dashboard**: `public/dashboard-Cursor.html` (supports Bento Grid, Cosmic Cyber, Swiss Architect, Aqua Web 2.0, Pop Brutalist, Steel Tactical, and Parchment in light and dark modes with `localStorage` persistence).

## Running Locally

```bash
npm install
npm test
npm run dev
```

To build the static production bundle:

```bash
npm run build
```

## Reference Scope & Factual Guardrails

Mechanism basis: [NIST CSRC Glossary — Hardware Security Module (HSM)](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm). Camera moves, palette, cutaways, and timing are original illustrative directions, not experimentally validated observations or claims about a specific commercial hardware product.
