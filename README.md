# Hardware Security Module (HSM) — 1,020-Frame Code-Driven Anatomy Explainer

![HSM Cryptographic Boundary Hero Schematic](./public/assets/hsm-anatomy-hero.jpg)

A deterministic **34-second, 30 fps (1,020 frames, indexed `0–1019`)** code-driven, anatomy-style motion explainer of a **Hardware Security Module (HSM)**, paired with a full SEO and AEO-optimized Medium technical article and a 7-theme architecture blueprint dashboard.

- **Mechanism Reference:** [NIST CSRC Glossary — Hardware Security Module (HSM)](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm)
- **Vertical:** Cybersecurity / Cryptographic Key Custody

---

## Visual & Engineering Specification

| Layer | Hex Token | Semantic Role |
| :--- | :--- | :--- |
| **Dark Technical Stage** | `#0B1019` | Non-glare reference plane |
| **Neutral Structural Material** | `#344257` | Physical chassis, heatsinks, and internal isolation walls |
| **Primary Transport / Signal** | `#00E5FF` | Inbound payload digests `H(m)`, key handles, and outbound signatures `σ` |
| **Energy / Actuation** | `#FFD166` | Physical thermal/avalanche entropy noise, gate latch actuation, and ALU work |
| **Control / State** | `#9D4EDD` | Active tamper mesh, policy/quorum verification, and `CKA_EXTRACTABLE=FALSE` lock |

### Camera & Timing Schedule (34s · 30 fps · Frames `0–1019`)

1. **Frames `0–149` (`0–5s`) — Reveal Boundary:** Establishes the full assembly and executes a measured three-quarter push toward the active cryptographic core while peeling back the outer shroud.
2. **Frames `150–299` (`5–10s`) — Generate Key:** Sectional close-up isolating only the components required for key birth (Physical TRNG noise source, RCT/APT health check, DRBG conditioner, and NVM Key Vault with explicit `CKA_EXTRACTABLE=FALSE` policy).
3. **Frames `300–509` (`10–17s`) — Authorize Request:** Tracks the primary causal pathway from the Host Bus I/O through the Authorization & Policy Gate, keeping signal inputs (`#00E5FF`), control predicates (`#9D4EDD`), and latch actuation (`#FFD166`) distinct.
4. **Frames `510–749` (`17–25s`) — Sign Internally:** Follows internal key fetch and constant-time masked signing inside the isolated ALU core, accompanied by a qualitative side-channel power-trace inset and ephemeral nonce zeroization.
5. **Frames `750–1019` (`25–34s`) — Verify & Audit:** Pulls back to a stable system overview showing public verification, hash-chained audit logging, and retained system losses/limits (bus latency, thermal dissipation, configuration dependency, and upstream payload trust boundaries).

---

## Included Artifacts

- `src/components/HsmAnatomyStage.tsx` — Interactive 1,020-frame SVG cutaway stage with camera rig, non-exportability toggle (`CKA_EXTRACTABLE`), export probe simulator, qualitative DPA waveform inset, and mass/charge/energy accounting.
- `src/components/TimelineController.tsx` — Frame-accurate scrubber (`0–1019`), act jump buttons, single-frame step controls, and playback speed selector.
- `src/components/MediumArticleSection.tsx` & `hsm-medium-article-Cursor.md` — Complete SEO/AEO-optimized Medium article with embedded hero schematic (`public/assets/hsm-anatomy-hero.jpg`) and one-click Markdown copy.
- `public/dashboard-Cursor.html` — Self-contained 7-theme (light/dark + `localStorage`) 10-dimension product and state-machine dashboard.

---

## Local Development & Build

```bash
# Install dependencies
npm install

# Start local development server
npm run dev

# Type-check and build production bundle into dist/
npm run build
```

---

## GitHub Metadata

- **About:** Deterministic 34s (1,020-frame @ 30fps) code-driven anatomy explainer of a Hardware Security Module (HSM) grounded in NIST CSRC architecture, with interactive cutaway stage and SEO-optimized Medium article.
- **Topics:** `hardware-security-module`, `hsm`, `cryptography`, `cybersecurity`, `nist`, `pkcs11`, `interactive-explainer`, `motion-design`, `react`, `typescript`
