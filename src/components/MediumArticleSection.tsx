import React, { useState } from 'react';
import { emitCanonicalEvent } from '../utils/telemetry';
import {
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  Shield,
  FileCode2,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';

export const FULL_MEDIUM_MARKDOWN = `# Inside the Cryptographic Boundary: A 1,020-Frame Anatomy of a Hardware Security Module (HSM)

**Subtitle:** Why private keys cannot survive in general-purpose RAM, how an HSM executes constant-time signatures inside a physical boundary, and why non-exportability is a deliberate policy choice rather than a magical default.

![Inside the Cryptographic Boundary — HSM Anatomy Hero Schematic](./assets/hsm-anatomy-hero.jpg)
*Figure 1: Conceptual cutaway schematic of a Hardware Security Module (HSM) on a dark technical stage (#0B1019). Neutral structural housing (#344257) encloses cyan signal transport (#00E5FF), gold physical entropy and actuation (#FFD166), and violet policy and tamper-control states (#9D4EDD). Conceptual schematic; not a claim about a specific commercial geometry.*

---

## BLUF: The Core Architectural Decision

Every cryptographic system eventually confronts a physical problem: **an algorithm is mathematical, but a secret key is physical state stored in silicon.** When a private key resides in general-purpose host memory, any process, kernel exploit, hypervisor snapshot, or DMA read that reaches those memory pages can copy the key without leaving a physical trace.

According to the [National Institute of Standards and Technology (NIST) Computer Security Resource Center (CSRC)](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm), a **Hardware Security Module (HSM)** is *"a physical computing device that safeguards and manages digital keys, performs encryption and decryption functions for digital signatures, strong authentication, and other cryptographic functions."*

Instead of bringing the private key to the application to sign data, an HSM inverts the data flow: **the host application sends a compact digest into the physical boundary, the HSM verifies authorization policy, computes the signature inside an isolated arithmetic core, zeroes intermediate registers, and returns only the resulting signature.**

To make this mechanism inspectable for platform architects, security engineers, and technical buyers, we built a deterministic **34-second, 30 fps (1,020-frame, indexed 0–1019)** code-driven anatomy explainer. Below is the complete frame-by-frame engineering breakdown, the governing conservation laws, and the operational trade-offs you must evaluate before deploying hardware-backed key custody.

---

## Visual Encoding Contract: Why Colors Represent Function, Not Decoration

Most cybersecurity visuals fail because they treat cryptography as abstract neon decoration. In an engineering cutaway, color must carry strict semantic meaning so a reviewer can trace causality at a glance:

| Visual Layer | Hex Token | Engineering Role in the Cutaway |
| :--- | :--- | :--- |
| **Technical Stage** | \`#0B1019\` | High-contrast dark reference plane eliminating visual glare |
| **Neutral Structure** | \`#344257\` | Physically plausible chassis, heatsinks, and substrate isolation walls |
| **Primary Transport / Signal** | \`#00E5FF\` | Inbound payload digests \`H(m)\`, key handles, and outbound signatures \`σ\` |
| **Energy / Actuation** | \`#FFD166\` | Physical thermal/avalanche entropy noise, gate latch actuation, and ALU work |
| **Control / State** | \`#9D4EDD\` | Active tamper-detection mesh, quorum policy verification, and \`CKA_EXTRACTABLE=FALSE\` lock |

All chromatic overlays in our 1,020-frame model represent **explanatory state overlays**, not literal optical emission from silicon.

---

## The 1,020-Frame (34-Second) Causal Walkthrough

### Act I — Frames 0–149 (0–5s): Reveal the Cryptographic Boundary

The first 150 frames establish the full physical assembly before executing a measured three-quarter camera push toward the active cryptographic core.

1. **Untrusted Host Space vs. Physical Enclosure:** On the left sits the general-purpose host operating system and application memory. On the right sits the neutral structural chassis (\`#344257\`) lined with an active tamper-detection serpentine mesh (\`#9D4EDD\`).
2. **Boundary Isolation:** As the top protective shroud peels back between frames 30 and 115, the cutaway reveals why the host CPU cannot simply map HSM key storage into its address space. A dedicated **DMA & Bus Firewall** sits across the physical I/O transceiver, rejecting direct memory reads.
3. **Zeroization Preparedness:** A continuous supervisor circuit monitors physical intrusion, voltage rails, and temperature envelopes. Crossing the boundary threshold triggers immediate zeroization of internal key registers.

---

### Act II — Frames 150–299 (5–10s): Internal Entropy & Key Generation

Between frames 150 and 299, the camera executes a sectional close-up that isolates **only the components required for key birth**, dimming downstream signing and audit blocks so the causal mechanism is unmistakable.

\`\`\`
Physical Noise (ΔV_thermal) ──► Health Check (RCT/APT) ──► Conditioner (DRBG) ──► Key Pair (K_priv, K_pub) + Policy[CKA_EXTRACTABLE=FALSE]
\`\`\`

* **Physical Noise Harvesting (\`#FFD166\`):** True randomness cannot be computed deterministically from software state alone. Dual physical noise sources sample thermal and avalanche electron jitter across biased semiconductor junctions.
* **Continuous Health Testing (\`#9D4EDD\`):** Before raw entropy reaches the conditioner, hardware comparators run Repetition Count Tests (RCT) and Adaptive Proportion Tests (APT) to verify the noise source has not stalled or become biased.
* **Non-Exportability as an Explicit Selected Configuration:** When \`K_priv\` is synthesized and written into Non-Volatile Memory (NVM Slot \`0x7F04\`), the administrator or provisioning ceremony binds policy attributes directly to the key object. **Non-exportability is an explicit selected configuration** (for example, setting \`CKA_EXTRACTABLE = FALSE\` and \`CKA_SENSITIVE = TRUE\` in PKCS#11). When selected, the hardware bus physically refuses any subsequent command to read or wrap the raw private key bytes outside the boundary.

---

### Act III — Frames 300–509 (10–17s): Authorize Request Along the Causal Pathway

A key that cannot be used is just an expensive brick; a key that can be used by any caller is an open signing oracle. Frames 300–509 track the primary causal pathway of a signing request while keeping **inputs (\`#00E5FF\`)**, **control overlays (\`#9D4EDD\`)**, and **gate actuation (\`#FFD166\`)** visually distinct:

1. **Inbound Transport (\`#00E5FF\`):** The host application hashes the payload locally to produce a compact digest \`H(m)\` and transmits \`[H(m), Key_Handle: 0x7F04, Session_Auth_Token]\` across the host interface. Notice what *does not* cross the bus: neither the multi-megabyte raw document nor the private key.
2. **Control & Quorum Verification (\`#9D4EDD\`):** The Authorization & Policy Gate inspects three independent conditions:
   * Is the cryptographic session authenticated (including \`m-of-n\` operator quorum tokens if enforced)?
   * Does key handle \`0x7F04\` permit the requested operation (\`CKA_SIGN == TRUE\`)?
   * Is the tamper supervisor state clean?
3. **Physical Latch Actuation (\`#FFD166\`):** Only when all control predicates evaluate to \`TRUE\` does the gold gate actuator close the internal bus latch, routing \`H(m)\` into the isolated cryptographic execution engine.

---

### Act IV — Frames 510–749 (17–25s): Sign Internally & Mask Side Channels

Once authorized, the HSM executes the mathematical signature inside its isolated Arithmetic Logic Unit (ALU).

\`\`\`
σ = Sign(K_priv, H(m), k_blind)   ──►   Emit(σ) via #00E5FF   ∧   Zeroize(k_blind, ALU_Registers)
\`\`\`

* **Internal-Only Key Fetch (\`#9D4EDD\`):** \`K_priv\` travels exclusively across the short internal bus from NVM Slot \`0x7F04\` into the ALU register file.
* **Fresh Blinding Nonce (\`#FFD166\`):** For schemes such as ECDSA or Schnorr, even a slight bias or reuse of the ephemeral per-signature nonce \`k\` allows an attacker to solve for \`K_priv\` algebraically. The internal TRNG injects a fresh, high-entropy blinding nonce for every signature.
* **Qualitative Side-Channel Inset:** Why do hardware modules consume extra power during signing? Unmasked scalar multiplication or modular exponentiation exhibits current spikes (\`I_dd\`) that correlate with the Hamming weight of secret key bits. As shown in our qualitative mathematical inset during Act IV, **constant-time dummy gates and randomized projective coordinates** flatten instantaneous current draw across \`0\` and \`1\` bit operations, trading deliberate thermal dissipation (\`Q_loss\`) for side-channel resistance.
* **Ephemeral Zeroization:** At frame 665, the moment signature \`σ\` is latched to the outbound buffer, the ALU actively overwrites \`k_blind\` and all intermediate working registers with \`0x0000\`.

---

### Act V — Frames 750–1019 (25–34s): Verify, Audit, and Retain Visible System Limits

In the final nine seconds, the camera pulls back to a stable full-system overview. The signature \`σ\` and a hash-chained audit entry \`L_n = HMAC(L_{n-1} || Op_Sign || Timestamp)\` exit over the cyan transport bus (\`#00E5FF\`) to the external verifier and SIEM collector. Any external party holding the public key \`K_pub\` can verify \`Verify(K_pub, H(m), σ) == TRUE\` with zero knowledge of \`K_priv\`.

Crucially, an honest engineering diagram must **retain visible losses, limits, and residual uncertainties** rather than pretending an HSM solves every security problem:

1. **The Signing Oracle Problem (Upstream Payload Uncertainty):** An HSM guarantees *which key* signed digest \`H(m)\` and that \`K_priv\` never left the boundary. It **cannot** verify whether a compromised host application hashed a fraudulent transaction before submitting \`H(m)\` over an authenticated session. Mitigating this requires multi-party quorum approval, deterministic payload parsers inside secure enclaves, or strict rate-limiting and anomaly detection on the audit stream.
2. **Configuration Risk (\`CKA_EXTRACTABLE\`):** Hardware custody is only as strict as the provisioning policy. If an operator generates or imports a key with \`CKA_EXTRACTABLE = TRUE\` and permits unconstrained key-wrapping keys (KEKs), an attacker with administrative credentials can wrap and exfiltrate the key legally through the API.
3. **Throughput and Thermal Envelopes:** Moving cryptographic execution across a PCIe or network boundary introduces serialization latency (\`+Δt_bus\`), and constant-time masked arithmetic converts electrical input work directly into heat (\`Q_heat\`) across the neutral chassis fins.

---

## Conservation Accounting Across the Cryptographic Boundary

To keep our schematic grounded in physical reality rather than software abstraction, every act in the 1,020-frame explainer tracks three physical conservation domains:

| Conservation Domain | Governing Mechanism Inside the HSM Cutaway |
| :--- | :--- |
| **Mass Accounting** | Closed physical system (\`Δm = 0\`). No physical token or key material exits the potted boundary; state changes occur solely via electron charge trapping in NVM and register flips. |
| **Charge Accounting** | Differential I/O signaling maintains net-zero charge transfer across coupling barriers; inside the ALU, balanced complementary dummy gates equalize instantaneous current (\`I_dd\`) per clock cycle. |
| **Energy Accounting** | Electrical input work (\`W_elec\`) from the regulated rail and backup battery balances against register state transitions plus continuous thermal dissipation (\`Q_heat\`) radiated through the \`#344257\` heatsink fins. |

---

## Architecture Decision Matrix: Software Key Store vs. Cloud KMS vs. Dedicated HSM

When should a VP of Platform Architecture or CISO mandate an HSM boundary over software memory or standard cloud key management?

| Decision Criterion | Host Software Key Store (OS RAM / Env Vars) | Managed Cloud KMS (Shared Multi-Tenant HSM Backing) | Dedicated / FIPS-Validated HSM Appliance or Partition |
| :--- | :--- | :--- | :--- |
| **Private Key Residency** | Loaded into host process virtual memory during execution | Generated and held inside provider HSM boundary | Dedicated physical or cryptographically isolated hardware boundary |
| **Vulnerability to Host RAM Dump** | High (core dumps, \`/proc/$pid/mem\`, cold-boot/snapshot leaks) | Low (keys never enter VM RAM; only API tokens reside on host) | Low (keys never enter host RAM; hardware DMA firewall blocks reads) |
| **Non-Exportability Control** | Software convention only; root user can read raw bytes | Enforced by cloud IAM and KMS API (keys cannot be exported raw) | Hardware-enforced via explicit \`CKA_EXTRACTABLE=FALSE\` attribute |
| **Latency Profile** | Nanoseconds (in-process CPU cache) | Milliseconds (HTTPS API round-trip over cloud network) | Microseconds to low milliseconds (local PCIe bus or LAN appliance) |
| **Primary Residual Risk** | Direct key exfiltration (silent, permanent compromise) | Stolen IAM credentials using KMS as a remote signing oracle | Compromised host session submitting unauthorized digests \`H(m)\` |

---

## Frequently Asked Questions (AEO Reference Block)

### What is a Hardware Security Module (HSM) according to NIST?
According to the [NIST Computer Security Resource Center (CSRC)](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm), a Hardware Security Module (HSM) is a physical computing device that safeguards and manages digital keys and performs encryption and decryption functions for digital signatures, strong authentication, and other cryptographic functions.

### Why is non-exportability described as an explicit selected configuration?
HSM standards such as PKCS#11 allow keys to be created with different attribute flags depending on operational backup requirements. Non-exportability requires explicitly setting \`CKA_EXTRACTABLE = FALSE\` (and \`CKA_SENSITIVE = TRUE\`) during key generation or import. When selected, the HSM firmware and hardware bus permanently block any API call attempting to read or wrap the plaintext private key out of the boundary.

### Does an HSM prevent a compromised server from signing malicious data?
No. An HSM prevents **key theft** (the attacker cannot copy the private key and sign offline), but if an attacker compromises the host application that already holds valid session credentials, they can ask the HSM to sign malicious digests while their access persists. Defending against authorized-session abuse requires quorum authorization (\`m-of-n\` approval), request rate limits, restricted key-usage policies, and real-time SIEM audit monitoring.

---

## Reference Scope & Production Disclosure

* **Primary Mechanism Reference:** [NIST CSRC Glossary — Hardware Security Module (HSM)](https://csrc.nist.gov/glossary/term/hardware_security_module_hsm).
* **Scope Note:** The NIST reference supports the underlying cryptographic process and boundary architecture. Camera moves, chromatic overlays (\`#0B1019\`, \`#344257\`, \`#00E5FF\`, \`#FFD166\`, \`#9D4EDD\`), cutaway proportions, qualitative side-channel waveforms, and 1,020-frame timing are original illustrative directions, not experimentally validated measurements of a specific commercial device. This article and interactive explainer do not constitute a certified hardware design, FIPS validation claim, or operational instruction for hazardous equipment.
`;

export const MediumArticleSection: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(FULL_MEDIUM_MARKDOWN);
    setCopied(true);
    emitCanonicalEvent('self_serve_cta_click', {
      content_type: 'medium_article_markdown',
      cta_target: 'copy_full_medium_article',
      placement: 'article_header',
    });
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section
      id="medium-article"
      className="mt-14 scroll-mt-20 rounded-2xl border border-[#344257] bg-[#0E1522] overflow-hidden shadow-2xl"
    >
      {/* Top Editorial & SEO Metadata Banner */}
      <div className="border-b border-[#344257] bg-[#111927] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#00E5FF]/15 px-3 py-1 text-xs font-mono-tech font-bold text-[#00E5FF] border border-[#00E5FF]/30">
            <BookOpen className="h-3.5 w-3.5" />
            EDITORIAL FEATURE · MEDIUM READY
          </span>
          <span className="rounded-md bg-[#9D4EDD]/20 px-2.5 py-1 text-xs font-mono-tech text-[#E9D5FF] border border-[#9D4EDD]/40">
            SEO + AEO CITATION OPTIMIZED
          </span>
          <span className="hidden md:inline-flex items-center gap-1 text-xs font-mono-tech text-[#94A3B8]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#00E5FF]" />
            JSON-LD TechArticle + FAQPage Injected
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setShowRawMarkdown(!showRawMarkdown);
              emitCanonicalEvent('content_engagement_click', {
                content_type: 'toggle_raw_markdown',
                cta_target: showRawMarkdown ? 'view_rendered' : 'view_markdown',
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#344257] bg-[#0B1019] hover:border-[#00E5FF] px-3 py-1.5 text-xs font-mono-tech text-[#CBD5E1] transition-colors cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5 text-[#FFD166]" />
            {showRawMarkdown ? 'View Rendered Article' : 'View Raw Markdown'}
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E5FF] hover:bg-[#33ECFF] text-[#0B1019] font-semibold px-3.5 py-1.5 text-xs font-mono-tech transition-colors cursor-pointer shadow"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                COPIED FOR MEDIUM!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Full Medium Markdown
              </>
            )}
          </button>
        </div>
      </div>

      {/* SEO / AEO Scorecard Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-[#344257]/70 bg-[#0B1019]/70 px-6 py-3 text-xs font-mono-tech">
        <div>
          <span className="text-[#94A3B8] block text-[10px]">PRIMARY KEYWORD</span>
          <span className="text-[#00E5FF] font-semibold">
            Hardware Security Module (HSM) Anatomy
          </span>
        </div>
        <div>
          <span className="text-[#94A3B8] block text-[10px]">SECONDARY TARGETS</span>
          <span className="text-[#E2E8F0]">
            Cryptographic boundary, non-exportable keys, PKCS#11 signing
          </span>
        </div>
        <div>
          <span className="text-[#94A3B8] block text-[10px]">PRIMARY CITATION BASIS</span>
          <a
            href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFD166] hover:underline inline-flex items-center gap-1"
          >
            NIST CSRC HSM Glossary <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
        <div>
          <span className="text-[#94A3B8] block text-[10px]">URL SLUG / READING TIME</span>
          <span className="text-[#C084FC]">
            /hardware-security-module-hsm-anatomy · 8 min read
          </span>
        </div>
      </div>

      {showRawMarkdown ? (
        <div className="p-6 bg-[#0B1019]">
          <pre className="overflow-x-auto rounded-xl border border-[#344257] bg-[#070A10] p-5 text-xs font-mono-tech text-[#CBD5E1] leading-relaxed whitespace-pre-wrap">
            {FULL_MEDIUM_MARKDOWN}
          </pre>
        </div>
      ) : (
        <article className="px-6 py-8 md:px-12 md:py-10 max-w-5xl mx-auto space-y-8 text-[#E2E8F0]">
          {/* Article Title & Subtitle */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>SYSTEM ARCHITECTURE & CRYPTOGRAPHIC CUSTODY</span>
              <span className="text-[#475569]">•</span>
              <span className="text-[#94A3B8]">PUBLISHED OCT 2026</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              Inside the Cryptographic Boundary: A 1,020-Frame Anatomy of a Hardware Security Module (HSM)
            </h1>

            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed">
              Why private keys cannot survive in general-purpose RAM, how an HSM executes constant-time signatures inside a physical boundary, and why non-exportability is a deliberate policy choice rather than a magical default.
            </p>
          </header>

          {/* Generated Hero Image with Technical Caption */}
          <figure className="rounded-xl overflow-hidden border border-[#344257] bg-[#0B1019] shadow-2xl">
            <img
              src="./assets/hsm-anatomy-hero.jpg"
              alt="Architectural cutaway schematic of a Hardware Security Module (HSM) showing neutral #344257 structural casing, #00E5FF cyan transport pathways, #FFD166 gold entropy actuation core, and #9D4EDD violet policy and tamper boundary controls"
              className="w-full h-auto object-cover max-h-[480px]"
            />
            <figcaption className="p-3.5 text-xs font-mono-tech text-[#94A3B8] border-t border-[#344257] bg-[#0E1522]">
              <strong className="text-[#00E5FF]">Figure 1 (Hero Schematic):</strong> Conceptual three-quarter cutaway of a Hardware Security Module (HSM) on a dark technical stage (<code className="text-[#CBD5E1]">#0B1019</code>). Neutral structural housing (<code className="text-[#CBD5E1]">#344257</code>) encloses cyan signal transport (<code className="text-[#00E5FF]">#00E5FF</code>), gold physical entropy and actuation (<code className="text-[#FFD166]">#FFD166</code>), and violet policy and tamper-control states (<code className="text-[#C084FC]">#9D4EDD</code>). Conceptual schematic; not a claim about a specific commercial geometry.
            </figcaption>
          </figure>

          {/* Section 1: BLUF */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white border-b border-[#344257] pb-2">
              1. BLUF: The Core Architectural Decision
            </h2>
            <p className="leading-relaxed text-[#CBD5E1]">
              Every cryptographic system eventually confronts a physical problem: <strong className="text-white">an algorithm is mathematical, but a secret key is physical state stored in silicon.</strong> When a private key resides in general-purpose host memory, any process, kernel exploit, hypervisor snapshot, or DMA read that reaches those memory pages can copy the key without leaving a physical trace.
            </p>
            <blockquote className="rounded-lg border-l-4 border-[#00E5FF] bg-[#0B1019] p-4 text-sm text-[#E2E8F0]">
              According to the{' '}
              <a
                href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00E5FF] underline hover:text-[#33ECFF]"
              >
                National Institute of Standards and Technology (NIST) Computer Security Resource Center (CSRC)
              </a>
              , a <strong>Hardware Security Module (HSM)</strong> is{' '}
              <em>
                &ldquo;a physical computing device that safeguards and manages digital keys, performs encryption and decryption functions for digital signatures, strong authentication, and other cryptographic functions.&rdquo;
              </em>
            </blockquote>
            <p className="leading-relaxed text-[#CBD5E1]">
              Instead of bringing the private key into host application memory to sign data, an HSM inverts the data flow: <strong className="text-[#00E5FF]">the host sends a compact digest into the physical boundary, the HSM verifies authorization policy, computes the signature inside an isolated arithmetic core, zeroes intermediate registers, and returns only the resulting signature.</strong>
            </p>
          </section>

          {/* Section 2: Visual Encoding Contract */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white border-b border-[#344257] pb-2">
              2. Visual Encoding Contract: Why Colors Represent Function, Not Decoration
            </h2>
            <p className="leading-relaxed text-[#CBD5E1]">
              Most cybersecurity visuals fail because they treat cryptography as abstract neon decoration. In an engineering cutaway, color must carry strict semantic meaning so an architect or auditor can trace causality at a glance. All chromatic overlays in our 1,020-frame model represent explanatory functional state overlays, not literal optical emission:
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#344257]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#111927] font-mono-tech text-[#94A3B8] border-b border-[#344257]">
                  <tr>
                    <th className="p-3">Visual Layer</th>
                    <th className="p-3">Hex Token</th>
                    <th className="p-3">Engineering Role in the Cutaway</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#344257]/60 bg-[#0B1019]">
                  <tr>
                    <td className="p-3 font-semibold text-white">Technical Stage</td>
                    <td className="p-3 font-mono-tech text-[#94A3B8]">#0B1019</td>
                    <td className="p-3 text-[#CBD5E1]">High-contrast dark reference plane eliminating visual glare</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#94A3B8]">Neutral Structure</td>
                    <td className="p-3 font-mono-tech text-[#94A3B8]">#344257</td>
                    <td className="p-3 text-[#CBD5E1]">Physically plausible chassis, heatsinks, and substrate isolation walls</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#00E5FF]">Primary Transport / Signal</td>
                    <td className="p-3 font-mono-tech text-[#00E5FF]">#00E5FF</td>
                    <td className="p-3 text-[#CBD5E1]">Inbound payload digests H(m), key handles, and outbound signatures σ</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#FFD166]">Energy / Actuation</td>
                    <td className="p-3 font-mono-tech text-[#FFD166]">#FFD166</td>
                    <td className="p-3 text-[#CBD5E1]">Physical thermal/avalanche entropy noise, gate latch actuation, and ALU work</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#C084FC]">Control / State</td>
                    <td className="p-3 font-mono-tech text-[#C084FC]">#9D4EDD</td>
                    <td className="p-3 text-[#CBD5E1]">Active tamper-detection mesh, quorum policy verification, and CKA_EXTRACTABLE=FALSE lock</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 3: 5-Act Breakdown */}
          <section className="space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-white border-b border-[#344257] pb-2">
              3. The 1,020-Frame (34-Second at 30 fps) Causal Walkthrough
            </h2>

            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#00E5FF]">
                    Act I — Frames 0–149 (0–5s): Reveal the Cryptographic Boundary
                  </h3>
                  <span className="rounded bg-[#344257]/50 px-2.5 py-0.5 text-xs font-mono-tech text-[#CBD5E1]">
                    Three-Quarter Camera Push
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  Establishes the full physical assembly before executing a measured three-quarter push toward the active cryptographic core. As the neutral chassis lid (<code className="text-[#94A3B8]">#344257</code>) and active violet tamper-detection mesh (<code className="text-[#C084FC]">#9D4EDD</code>) peel back, the cutaway reveals the DMA &amp; Bus Firewall separating untrusted host memory from internal registers. Crossing physical tamper thresholds triggers immediate zeroization of internal key storage.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#FFD166]">
                    Act II — Frames 150–299 (5–10s): Generate Key Inside the Boundary
                  </h3>
                  <span className="rounded bg-[#FFD166]/20 px-2.5 py-0.5 text-xs font-mono-tech text-[#FFD166]">
                    Sectional Close-Up
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  Isolates only the components required for key birth. Dual physical noise diodes harvest thermal/avalanche jitter (<code className="text-[#FFD166]">#FFD166</code>), pass continuous Repetition Count and Adaptive Proportion health checks (<code className="text-[#C084FC]">#9D4EDD</code>), and seed the deterministic conditioner to synthesize <code className="text-[#00E5FF]">K_priv</code> inside Non-Volatile Memory Slot <code className="text-[#00E5FF]">0x7F04</code>. Crucially, <strong>non-exportability is an explicit selected configuration</strong> (<code className="text-[#C084FC]">CKA_EXTRACTABLE = FALSE</code>): when selected, the hardware bus permanently blocks raw key extraction.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#C084FC]">
                    Act III — Frames 300–509 (10–17s): Authorize Request Along the Causal Pathway
                  </h3>
                  <span className="rounded bg-[#9D4EDD]/20 px-2.5 py-0.5 text-xs font-mono-tech text-[#E9D5FF]">
                    Causal Pathway Track
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  Tracks the inbound signing request (<code className="text-[#00E5FF]">#00E5FF</code>) carrying only payload digest <code className="text-[#00E5FF]">H(m)</code>, key handle <code className="text-[#00E5FF]">0x7F04</code>, and session credentials. The violet Authorization &amp; Policy Gate (<code className="text-[#C084FC]">#9D4EDD</code>) validates operator quorum (<code className="text-[#C084FC]">m-of-n</code>), session state, and <code className="text-[#C084FC]">CKA_SIGN == TRUE</code> before gold actuation (<code className="text-[#FFD166]">#FFD166</code>) closes the internal bus latch.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-[#00E5FF]">
                    Act IV — Frames 510–749 (17–25s): Sign Internally &amp; Qualitative Side-Channel Inset
                  </h3>
                  <span className="rounded bg-[#00E5FF]/20 px-2.5 py-0.5 text-xs font-mono-tech text-[#00E5FF]">
                    ALU Focus + Qualitative Inset
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  Follows <code className="text-[#C084FC]">K_priv</code> across the internal-only bus into the isolated Arithmetic Logic Unit alongside <code className="text-[#00E5FF]">H(m)</code> and a fresh blinding nonce <code className="text-[#FFD166]">k_blind</code>. A dedicated qualitative mathematical inset illustrates how constant-time dummy gates flatten instantaneous current draw (<code className="text-[#FFD166]">ΔI_dd ≈ 0</code>) across 0 and 1 bit operations. Only signature <code className="text-[#00E5FF]">σ</code> exits over the cyan transport bus while intermediate registers zeroize (<code className="text-[#FFD166]">0x0000</code>).
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-white">
                    Act V — Frames 750–1019 (25–34s): Verify, Audit, and Retain Visible System Limits
                  </h3>
                  <span className="rounded bg-[#344257] px-2.5 py-0.5 text-xs font-mono-tech text-white">
                    Stable System Overview
                  </span>
                </div>
                <p className="text-sm text-[#CBD5E1] leading-relaxed">
                  Pulls back to a stable full-system overview. External verifiers confirm <code className="text-[#00E5FF]">Verify(K_pub, H(m), σ) == TRUE</code> alongside the hash-chained audit entry <code className="text-[#00E5FF]">L_n = HMAC(L_n-1 || Op_Sign || t)</code>, while retaining visible system limits: I/O bus serialization latency, thermal dissipation across chassis fins, configuration sensitivity, and upstream host payload trust boundaries.
                </p>
              </div>
            </div>
          </section>

          {/* Section 4: Decision Matrix */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold text-white border-b border-[#344257] pb-2">
              4. Architecture Decision Matrix: Software Key Store vs. Cloud KMS vs. Dedicated HSM
            </h2>
            <div className="overflow-x-auto rounded-xl border border-[#344257]">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#111927] font-mono-tech text-[#94A3B8] border-b border-[#344257]">
                  <tr>
                    <th className="p-3">Decision Criterion</th>
                    <th className="p-3">Host Software Key Store (RAM)</th>
                    <th className="p-3">Managed Cloud KMS</th>
                    <th className="p-3 text-[#00E5FF]">Dedicated HSM Boundary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#344257]/60 bg-[#0B1019]">
                  <tr>
                    <td className="p-3 font-semibold text-white">Private Key Residency</td>
                    <td className="p-3 text-[#CBD5E1]">Loaded into host process virtual RAM</td>
                    <td className="p-3 text-[#CBD5E1]">Shared provider HSM backing</td>
                    <td className="p-3 text-[#00E5FF]">Dedicated physical cryptographic boundary</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Host Memory Dump Exposure</td>
                    <td className="p-3 text-[#FFD166]">High (core dump / DMA / snapshot)</td>
                    <td className="p-3 text-[#CBD5E1]">Low (only IAM session tokens in RAM)</td>
                    <td className="p-3 text-[#00E5FF]">Zero (hardware DMA firewall blocks reads)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Non-Exportability Enforcement</td>
                    <td className="p-3 text-[#CBD5E1]">Process permissions only</td>
                    <td className="p-3 text-[#CBD5E1]">Cloud control-plane policy</td>
                    <td className="p-3 text-[#C084FC]">Selected hardware flag (CKA_EXTRACTABLE=FALSE)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-white">Primary Residual Risk</td>
                    <td className="p-3 text-[#CBD5E1]">Silent permanent key theft</td>
                    <td className="p-3 text-[#CBD5E1]">Compromised IAM role signing abuse</td>
                    <td className="p-3 text-[#CBD5E1]">Compromised host submitting fraudulent H(m)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Section 5: Reference Scope */}
          <section className="rounded-xl border border-[#344257] bg-[#0B1019] p-5 space-y-2 text-xs text-[#94A3B8]">
            <div className="flex items-center gap-2 font-mono-tech font-bold text-[#E2E8F0]">
              <Shield className="h-4 w-4 text-[#00E5FF]" />
              MECHANISM REFERENCE &amp; PRODUCTION SCOPE DISCLOSURE
            </div>
            <p className="leading-relaxed">
              <strong>Mechanism Reference:</strong>{' '}
              <a
                href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00E5FF] underline inline-flex items-center gap-1"
              >
                NIST Computer Security Resource Center (CSRC) — Hardware Security Module (HSM) Definition
                <ExternalLink className="h-3 w-3" />
              </a>
              .
            </p>
            <p className="leading-relaxed">
              <strong>Reference Scope:</strong> The NIST reference supports the underlying cryptographic process and boundary architecture. Camera moves, palette (<code className="text-[#CBD5E1]">#0B1019</code>, <code className="text-[#CBD5E1]">#344257</code>, <code className="text-[#00E5FF]">#00E5FF</code>, <code className="text-[#FFD166]">#FFD166</code>, <code className="text-[#C084FC]">#9D4EDD</code>), cutaways, qualitative waveform diagrams, and 1,020-frame timing are original illustrative directions, not experimentally validated observations of a specific commercial product. This brief is not a certified design, simulation result, medical recommendation, or operational instruction for hazardous equipment.
            </p>
          </section>
        </article>
      )}
    </section>
  );
};
