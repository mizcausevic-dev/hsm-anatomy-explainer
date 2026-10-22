import React from 'react';

export const ARTICLE_METADATA = {
  title:
    'Inside the Cryptographic Boundary: A 1,020-Frame Engineering Anatomy of Hardware Security Modules (HSMs)',
  subtitle:
    'How physical tamper meshes, internal entropy sources, quorum policy gates, and non-exportable key registers sign millions of digests without ever exposing a private key to host memory.',
  author: 'Mirza Causevic',
  organization: 'Kinetic Gain LLC',
  readingTime: '9 min read',
  publishedDate: 'October 2026',
  canonicalReference: 'https://csrc.nist.gov/glossary/term/hardware_security_module_hsm',
  seoKeywords: [
    'Hardware Security Module',
    'HSM Architecture',
    'Cryptographic Boundary',
    'Non-Exportable Keys',
    'PKCS11 CKA_EXTRACTABLE',
    'Root of Trust',
    'NIST CSRC HSM',
    'Hardware Key Management',
  ],
};

export const MediumArticleView: React.FC = () => {
  const [copiedMarkdown, setCopiedMarkdown] = React.useState(false);

  const handleCopyMarkdown = () => {
    const el = document.getElementById('medium-article-content');
    if (el) {
      navigator.clipboard.writeText(el.innerText);
      setCopiedMarkdown(true);
      setTimeout(() => setCopiedMarkdown(false), 2500);
    }
  };

  return (
    <article className="mx-auto max-w-4xl rounded-2xl border border-[#344257]/80 bg-[#0E1522] p-6 md:p-10 shadow-2xl">
      {/* Editorial Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#344257]/60 pb-4">
        <div className="flex items-center gap-2 text-xs font-mono text-[#00E5FF]">
          <span className="rounded bg-[#00E5FF]/15 px-2.5 py-1 border border-[#00E5FF]/40">
            SEO / GEO / AEO OPTIMIZED ARTICLE
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">{ARTICLE_METADATA.readingTime}</span>
          <span className="text-slate-400">·</span>
          <span className="text-[#FFD166]">Primary Ref: NIST CSRC</span>
        </div>

        <button
          onClick={handleCopyMarkdown}
          className="rounded-lg border border-[#00E5FF]/50 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-mono font-semibold text-[#00E5FF] transition hover:bg-[#00E5FF]/20"
        >
          {copiedMarkdown ? 'Copied Article Text ✓' : 'Copy Full Article for Medium'}
        </button>
      </div>

      {/* Hero Image Preview inside the Article */}
      <figure className="mb-8 overflow-hidden rounded-xl border border-[#344257] bg-[#0B1019]">
        <img
          src="./hero-hsm-anatomy.svg"
          alt="Hardware Security Module (HSM) Cryptographic Boundary & Causal Signing Anatomy Hero Diagram"
          className="w-full h-auto object-cover"
        />
        <figcaption className="border-t border-[#344257]/60 bg-[#0B1019] px-4 py-2.5 text-xs font-mono text-slate-400">
          Figure 1 (Hero Image): Conceptual cutaway of a Hardware Security Module (HSM) on a dark technical stage (#0B1019). Cyan (#00E5FF) traces primary signal transport, Gold (#FFD166) indicates physical entropy and arithmetic actuation, and Violet (#9D4EDD) marks control policy and non-exportability enforcement. Explanatory schematic based on NIST CSRC definitions; not a specific vendor geometry.
        </figcaption>
      </figure>

      <div id="medium-article-content" className="space-y-6 text-slate-200 leading-relaxed">
        <header className="space-y-3 border-b border-[#344257]/60 pb-6">
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-white">
            {ARTICLE_METADATA.title}
          </h1>
          <p className="text-base md:text-lg text-slate-300">
            {ARTICLE_METADATA.subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-400">
            <span>By {ARTICLE_METADATA.author} ({ARTICLE_METADATA.organization})</span>
            <span>·</span>
            <span>Vertical: Cybersecurity &amp; Cryptographic Infrastructure</span>
            <span>·</span>
            <a
              href={ARTICLE_METADATA.canonicalReference}
              target="_blank"
              rel="noreferrer"
              className="text-[#00E5FF] underline hover:text-cyan-300"
            >
              Source Basis: NIST CSRC HSM Glossary
            </a>
          </div>
        </header>

        {/* BLUF / Fact-First Lede for AEO & Executive Readers */}
        <section className="rounded-xl border border-[#00E5FF]/40 bg-[#0B1019] p-5">
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-[#00E5FF] mb-2">
            Executive Summary (BLUF)
          </h2>
          <p className="text-sm md:text-base text-slate-200">
            Software-only key storage fails under a single condition: if an operating system, hypervisor, or application process can read a private key into general-purpose RAM to compute a signature, an attacker with kernel, memory-dump, or snapshot access can copy that key and forge signatures indefinitely. A <strong>Hardware Security Module (HSM)</strong> eliminates key exfiltration by inverting the dataflow. Instead of fetching the private key to the data, the host sends a compact message digest inward across a physical and logical <strong>cryptographic boundary</strong>. When configured with <code>CKA_EXTRACTABLE = FALSE</code>, the private key is born inside the boundary, executes inside a side-channel-masked arithmetic unit, and never resolves on an external bus.
          </p>
        </section>

        {/* Section 1: NIST Definition & Architectural Premise */}
        <section className="space-y-3">
          <h2 className="text-xl md:text-2xl font-bold text-white">
            1. What a Hardware Security Module Actually Enforces
          </h2>
          <p>
            The National Institute of Standards and Technology (NIST) Computer Security Resource Center defines a Hardware Security Module as a physical computing device that safeguards and manages digital keys, performs encryption and decryption functions for digital signatures, strong authentication, and other cryptographic functions. The operational mechanism behind that definition is a strict separation between <strong>key possession</strong> and <strong>key usage</strong>.
          </p>
          <p>
            In standard application servers, cryptographic libraries load private scalars into virtual memory pages. Even when encrypted at rest on disk, the key must be decrypted into CPU registers or L1/L2 cache during signing. An HSM replaces software trust with an explicit hardware contract:
          </p>
          <ul className="list-disc pl-6 space-y-2 text-slate-300">
            <li>
              <strong>Physical Perimeter (#344257 Material Stage):</strong> An enclosure wrapped in a tamper-responsive conductive mesh that monitors continuity, voltage, and temperature envelopes. Physical intrusion triggers active zeroization of internal key storage.
            </li>
            <li>
              <strong>Signal Transport Plane (#00E5FF Cyan):</strong> A constrained command ingress and egress parser that accepts only public parameters, message digests, and session handles, and emits only completed signatures or public keys.
            </li>
            <li>
              <strong>Energy &amp; Arithmetic Actuation (#FFD166 Gold):</strong> Internal physical noise sources for True Random Number Generation (TRNG) and a dedicated Cryptographic Arithmetic Logic Unit (ALU) that performs modular exponentiation or elliptic-curve scalar multiplication.
            </li>
            <li>
              <strong>Control &amp; Policy State (#9D4EDD Violet):</strong> Access control gates enforcing M-of-N operator quorums and key object attribute flags, specifically the selected configuration <code>CKA_EXTRACTABLE = FALSE</code>.
            </li>
          </ul>
        </section>

        {/* Section 2: The 34-Second, 1,020-Frame Causal Walkthrough */}
        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-bold text-white">
            2. Frame-by-Frame Causal Anatomy (34 Seconds · 30 FPS · 1,020 Frames)
          </h2>
          <p>
            To make the internal causality concrete without inventing proprietary vendor dimensions, our interactive motion explainer decomposes a complete HSM lifecycle into five frame-locked phases indexed from frame <code>0</code> to <code>1019</code>.
          </p>

          <div className="space-y-4">
            <div className="rounded-lg border border-[#344257] bg-[#111927] p-4">
              <h3 className="font-mono text-sm font-bold text-[#00E5FF]">
                Frames 0–149 (0–5s) · Phase 1: Reveal Boundary
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                The camera establishes the full assembly: the untrusted host environment on the left, the shielded HSM enclosure in the center, and the external relying-party verifier on the right. A measured three-quarter push focuses on the active cryptographic perimeter. Standby battery bias maintains the tamper detection loop: if the conductive serpentine mesh is severed or drilled, the zeroization crowbar discharges internal key registers before readout can occur.
              </p>
            </div>

            <div className="rounded-lg border border-[#344257] bg-[#111927] p-4">
              <h3 className="font-mono text-sm font-bold text-[#FFD166]">
                Frames 150–299 (5–10s) · Phase 2: Generate Key Inside the Boundary
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                A sectional close-up isolates only the components required for key birth: the physical entropy source (avalanche/thermal noise), continuous health tests (Repetition Count and Adaptive Proportion tests), the Deterministic Random Bit Generator (DRBG), and Internal Key Slot #04. The private key <code>K_priv</code> is written directly into internal registers with <code>CKA_SENSITIVE = TRUE</code> and the explicit selected configuration <code>CKA_EXTRACTABLE = FALSE</code>. Only the derived public key <code>K_pub</code> is permitted to cross the egress boundary.
              </p>
            </div>

            <div className="rounded-lg border border-[#344257] bg-[#111927] p-4">
              <h3 className="font-mono text-sm font-bold text-[#9D4EDD]">
                Frames 300–509 (10–17s) · Phase 3: Authorize Signing Request
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                The camera tracks the primary causal pathway from the host ingress bus through the command parser and into the Access Control &amp; Policy Gate. The host transmits a 32-byte digest <code>H(m)</code> (cyan transport overlay) alongside M-of-N operator authentication tokens (violet control overlay). Keeping signal inputs distinct from control state shows why a valid network packet alone cannot trigger a signature: the violet policy gate remains closed until quorum credentials and key-usage attributes (<code>SIGN_ONLY</code>) evaluate to true.
              </p>
            </div>

            <div className="rounded-lg border border-[#344257] bg-[#111927] p-4">
              <h3 className="font-mono text-sm font-bold text-[#FFD166]">
                Frames 510–749 (17–25s) · Phase 4: Sign Internally &amp; Zeroize Ephemerals
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Once authorized, Key Slot #04 releases <code>K_priv</code> onto an internal-only bus connected exclusively to the Cryptographic ALU. Simultaneously, the TRNG supplies a fresh ephemeral nonce <code>k</code>. As shown in the qualitative mathematical inset, the ALU computes the signature tuple <code>(r, s)</code> using side-channel-masked modular arithmetic, immediately zeroes the ephemeral nonce register <code>k</code> to prevent state remanence, and routes only <code>(r, s)</code> to the egress buffer. The hardware export gate physically blocks <code>K_priv</code> from reaching the output parser.
              </p>
            </div>

            <div className="rounded-lg border border-[#344257] bg-[#111927] p-4">
              <h3 className="font-mono text-sm font-bold text-[#00E5FF]">
                Frames 750–1019 (25–34s) · Phase 5: Verify, Audit, and Retain Visible Limits
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                The camera pulls back to a stable full-system overview. The external verifier confirms <code>Verify(K_pub, H(m), σ) == TRUE</code> without ever learning <code>K_priv</code>, while the HSM commits a signed, hash-chained audit record (<code>Log_n = H(Log_n-1 || Event)</code>). Crucially, the overview retains visible engineering trade-offs: bus serialization latency, thermal energy dissipation (<code>ΔQ</code>), and the fundamental operational boundary limit.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Comparison Table for AEO Extraction */}
        <section className="space-y-3">
          <h2 className="text-xl md:text-2xl font-bold text-white">
            3. Architectural Comparison: Software Key Stores vs. HSM Boundary
          </h2>
          <div className="overflow-x-auto rounded-xl border border-[#344257]">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-[#162032] font-mono text-slate-200">
                <tr>
                  <th className="p-3 border-b border-[#344257]">Mechanism Dimension</th>
                  <th className="p-3 border-b border-[#344257]">Software Key Store (OS RAM)</th>
                  <th className="p-3 border-b border-[#344257]">HSM (CKA_EXTRACTABLE = FALSE)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#344257]/60 bg-[#0B1019] text-slate-300">
                <tr>
                  <td className="p-3 font-semibold text-white">Key Birth &amp; Entropy</td>
                  <td className="p-3">OS PRNG (shared kernel entropy pool)</td>
                  <td className="p-3">Dedicated internal physical TRNG + health conditioning</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-white">Private Key Location During Sign</td>
                  <td className="p-3">Loaded into host virtual memory &amp; CPU cache</td>
                  <td className="p-3">Confined to internal HSM register &amp; masked ALU bus</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-white">Effect of Host Memory Dump</td>
                  <td className="p-3">Full private key recovery; permanent compromise</td>
                  <td className="p-3">Attacker obtains session token at best; key stays inside boundary</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-white">Exportability Control</td>
                  <td className="p-3">Software ACLs (bypassable by root/admin)</td>
                  <td className="p-3">Hardware/firmware policy lock set at generation</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-white">Primary Operational Costs</td>
                  <td className="p-3">Near-zero bus latency; no dedicated hardware</td>
                  <td className="p-3">PCIe/Network serialization latency, thermal load, quorum friction</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Engineering Limits, Losses, and Honest Trade-Offs */}
        <section className="space-y-3">
          <h2 className="text-xl md:text-2xl font-bold text-white">
            4. What an HSM Cannot Save You From: Visible Limits and Uncertainty
          </h2>
          <p>
            Treating an HSM as magic security dust leads to architectural failure. A rigorous engineering model keeps three limits visible at all times:
          </p>
          <ol className="list-decimal pl-6 space-y-2 text-slate-300">
            <li>
              <strong>Non-Exportability Is a Selected Configuration, Not an Automatic Law:</strong> Most HSMs support key wrapping (exporting a private key encrypted under a Key Encryption Key) for backup and cluster cloning. If an administrator provisions a key with <code>CKA_EXTRACTABLE = TRUE</code> or allows unauthenticated wrap templates, the boundary guarantee can be bypassed through policy misconfiguration.
            </li>
            <li>
              <strong>The Confused Deputy Problem (Host Intent vs. Key Confinement):</strong> An HSM guarantees <em>where</em> the signature happens, not <em>whether the payload digest is honest</em>. If a compromised host application holds valid session credentials and submits a malicious transaction digest <code>H(m_evil)</code>, the HSM will dutifully verify the session token, sign the digest, and log the event. Mitigating this requires multi-party quorum approval (M-of-N) and independent payload verification before signing.
            </li>
            <li>
              <strong>Physical Serialization &amp; Thermal Accounting:</strong> Every signing request crosses a physical bus (PCIe or TLS-over-TCP), incurs command parsing overhead, and dissipates electrical energy as heat inside an epoxied, thermally insulated enclosure. High-throughput architectures sign compact 32-byte digests or Merkle roots rather than streaming megabytes of raw payload across the boundary.
            </li>
          </ol>
        </section>

        {/* Section 5: Scope & Factual Disclosure */}
        <section className="rounded-xl border border-[#344257] bg-[#111826] p-4 text-xs font-mono text-slate-400 space-y-1.5">
          <div className="font-bold text-slate-200">REFERENCE SCOPE &amp; VERIFICATION STATEMENT</div>
          <p>
            Mechanism basis: <a href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm" target="_blank" rel="noreferrer" className="text-[#00E5FF] underline">NIST CSRC Glossary — Hardware Security Module (HSM)</a>. Camera moves, color palette (#0B1019, #344257, #00E5FF, #FFD166, #9D4EDD), cutaway geometry, and frame timing (0–1019 at 30 fps) are original illustrative directions designed for conceptual clarity. Qualitative telemetry curves illustrate energy/signal conservation and are not empirical oscilloscope captures or claims about a specific commercial device.
          </p>
        </section>
      </div>
    </article>
  );
};
