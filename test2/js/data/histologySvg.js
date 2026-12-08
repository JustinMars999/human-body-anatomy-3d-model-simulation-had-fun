/**
 * Publication-Grade Clinical Histology & Cellular Cross-Section Micro-Atlas (Inline SVG)
 * Maps structure keys (glans, prepuce, testis, epididymis, corpora_cavernosa, prostate,
 * spermatic_cord, bxo) to clean, labeled medical-textbook histological diagrams.
 */

export const HISTOLOGY_DIAGRAMS = {
  prepuce: {
    title: 'Prepuce (Foreskin) — Double-Layered Histology',
    stain: 'H&E Schematic · 100×',
    caption: 'Outer keratinized skin folds into thin non-keratinized inner mucosa rich in Langerhans dendritic cells & Meissner mechanoreceptors.',
    svg: `<svg viewBox="0 0 320 156" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Prepuce histological cross-section">
      <rect width="320" height="156" rx="10" fill="#fbfdff"/>
      <!-- Outer keratinized skin (top) -->
      <rect x="12" y="14" width="182" height="12" rx="3" fill="#e5b899" stroke="#b98360" stroke-width="1"/>
      <rect x="12" y="26" width="182" height="18" fill="#f2d2be" stroke="#c99679" stroke-width="0.9"/>
      <!-- Dartos smooth muscle & vessels (middle) -->
      <rect x="12" y="44" width="182" height="44" fill="#fae5e3" stroke="#d89b96" stroke-width="0.9"/>
      <path d="M18 56 Q55 50 92 58 T188 55" stroke="#c85a62" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.65"/>
      <path d="M18 72 Q65 78 112 70 T188 74" stroke="#c85a62" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.65"/>
      <circle cx="62" cy="64" r="5" fill="#dc2626" opacity="0.75"/>
      <circle cx="136" cy="63" r="6" fill="#2563eb" opacity="0.72"/>
      <!-- Inner lamina propria with Meissner corpuscles -->
      <rect x="12" y="88" width="182" height="28" fill="#fdeef2" stroke="#e4a8b8" stroke-width="0.9"/>
      <ellipse cx="48" cy="105" rx="7" ry="10" fill="#f59e0b" opacity="0.45" stroke="#b45309" stroke-width="1.2"/>
      <path d="M44 101 Q48 104 52 101 M44 106 Q48 109 52 106" stroke="#92400e" stroke-width="1" fill="none"/>
      <ellipse cx="148" cy="105" rx="7" ry="10" fill="#f59e0b" opacity="0.45" stroke="#b45309" stroke-width="1.2"/>
      <!-- Inner non-keratinized mucosa with Langerhans cells -->
      <rect x="12" y="116" width="182" height="24" rx="3" fill="#f9c6d3" stroke="#be123c" stroke-width="1"/>
      <!-- Langerhans dendritic cells -->
      <g stroke="#7c3aed" stroke-width="1.5" fill="#7c3aed">
        <circle cx="92" cy="127" r="3"/><path d="M92 127 L84 120 M92 127 L100 121 M92 127 L86 135 M92 127 L99 134"/>
        <circle cx="170" cy="128" r="3"/><path d="M170 128 L163 121 M170 128 L178 122 M170 128 L165 135"/>
      </g>
      <!-- Clinical Labels -->
      <g font-family="Inter,sans-serif" font-size="8.6" font-weight="600" fill="#1e293b">
        <line x1="194" y1="24" x2="206" y2="24" stroke="#64748b" stroke-dasharray="2,2"/><text x="209" y="27">Outer Keratinized Skin</text>
        <line x1="194" y1="65" x2="206" y2="65" stroke="#b91c1c" stroke-dasharray="2,2"/><text x="209" y="68" fill="#991b1b">Dartos Smooth Muscle</text>
        <line x1="155" y1="104" x2="206" y2="100" stroke="#b45309" stroke-dasharray="2,2"/><text x="209" y="103" fill="#92400e">Meissner Corpuscles</text>
        <line x1="174" y1="128" x2="206" y2="128" stroke="#6d28d9" stroke-dasharray="2,2"/><text x="209" y="131" fill="#5b21b6">CD4+ Langerhans Cells</text>
        <text x="209" y="143" font-size="7.6" font-weight="500" fill="#64748b">(Inner Non-Keratinized)</text>
      </g>
    </svg>`,
  },

  glans: {
    title: 'Glans Penis & Spongiosum Micro-Anatomy',
    stain: 'H&E Schematic · 100×',
    caption: 'Thin stratified squamous epithelium directly fused to dense lamina propria with genital end-bulbs over corpus spongiosum venous sinusoids.',
    svg: `<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Glans penis histology">
      <rect width="320" height="150" rx="10" fill="#fbfdff"/>
      <!-- Thin stratified squamous epithelium -->
      <path d="M12 24 Q55 18 100 24 T188 22 L188 44 Q145 38 100 46 T12 42 Z" fill="#f3b6c4" stroke="#be123c" stroke-width="1"/>
      <!-- Dense dermal papillae & sensory end-bulbs -->
      <rect x="12" y="43" width="176" height="36" fill="#fce7f3" stroke="#db2777" stroke-width="0.8"/>
      <circle cx="52" cy="58" r="7" fill="#fef08a" stroke="#ca8a04" stroke-width="1.4"/>
      <circle cx="52" cy="58" r="2.5" fill="#ca8a04"/>
      <circle cx="132" cy="60" r="7" fill="#fef08a" stroke="#ca8a04" stroke-width="1.4"/>
      <circle cx="132" cy="60" r="2.5" fill="#ca8a04"/>
      <!-- Spongiosum venous sinusoids -->
      <rect x="12" y="79" width="176" height="58" rx="4" fill="#f8d7da" stroke="#9f1239" stroke-width="1"/>
      <ellipse cx="48" cy="108" rx="22" ry="13" fill="#be123c" opacity="0.28" stroke="#9f1239" stroke-width="1.2"/>
      <ellipse cx="104" cy="106" rx="26" ry="15" fill="#be123c" opacity="0.28" stroke="#9f1239" stroke-width="1.2"/>
      <ellipse cx="158" cy="110" rx="19" ry="12" fill="#be123c" opacity="0.28" stroke="#9f1239" stroke-width="1.2"/>
      <!-- Labels -->
      <g font-family="Inter,sans-serif" font-size="8.6" font-weight="600" fill="#1e293b">
        <line x1="188" y1="32" x2="202" y2="32" stroke="#be123c" stroke-dasharray="2,2"/><text x="205" y="35">Stratified Squamous</text>
        <text x="205" y="45" font-size="7.5" font-weight="500" fill="#64748b">(Moist / Mild Keratin)</text>
        <line x1="139" y1="60" x2="202" y2="66" stroke="#b45309" stroke-dasharray="2,2"/><text x="205" y="69" fill="#92400e">Genital End-Bulbs</text>
        <text x="205" y="79" font-size="7.5" font-weight="500" fill="#64748b">(Dorsal Nerve S2–S4)</text>
        <line x1="178" y1="110" x2="202" y2="110" stroke="#9f1239" stroke-dasharray="2,2"/><text x="205" y="113" fill="#881337">Venous Sinusoids</text>
        <text x="205" y="123" font-size="7.5" font-weight="500" fill="#64748b">(Corpus Spongiosum)</text>
      </g>
    </svg>`,
  },

  testis: {
    title: 'Testis — Seminiferous Tubule & Leydig Cells',
    stain: 'H&E Schematic · 200×',
    caption: 'Tunica albuginea encloses coiled seminiferous tubules (Sertoli nurse cells + germ cell maturation) with testosterone-secreting Leydig cells in interstitium.',
    svg: `<svg viewBox="0 0 320 156" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Seminiferous tubule histology">
      <rect width="320" height="156" rx="10" fill="#fbfdff"/>
      <!-- Tunica Albuginea left band -->
      <rect x="10" y="12" width="18" height="132" rx="4" fill="#e2e8f0" stroke="#64748b" stroke-width="1.2"/>
      <path d="M15 20 L15 136 M22 20 L22 136" stroke="#94a3b8" stroke-width="1" stroke-dasharray="6,3"/>
      <!-- Main Seminiferous Tubule cross-section -->
      <circle cx="106" cy="78" r="56" fill="#f3e8ff" stroke="#7e22ce" stroke-width="2"/>
      <circle cx="106" cy="78" r="24" fill="#ffffff" stroke="#c084fc" stroke-width="1" stroke-dasharray="3,2"/>
      <!-- Spermatogonia ring (outer) -->
      <g fill="#6b21a8">
        <circle cx="106" cy="30" r="4.5"/><circle cx="140" cy="44" r="4.5"/><circle cx="154" cy="78" r="4.5"/>
        <circle cx="140" cy="112" r="4.5"/><circle cx="106" cy="126" r="4.5"/><circle cx="72" cy="112" r="4.5"/>
        <circle cx="58" cy="78" r="4.5"/><circle cx="72" cy="44" r="4.5"/>
      </g>
      <!-- Sertoli tall pyramidal cells -->
      <polygon points="106,52 98,35 114,35" fill="#0d9488" opacity="0.65"/>
      <polygon points="132,78 148,70 148,86" fill="#0d9488" opacity="0.65"/>
      <polygon points="80,78 64,70 64,86" fill="#0d9488" opacity="0.65"/>
      <!-- Spermatozoa tails in lumen -->
      <path d="M98 76 Q104 70 112 75 M100 84 Q108 88 114 81" stroke="#4f46e5" stroke-width="1.4" fill="none"/>
      <!-- Interstitial Leydig Cell cluster -->
      <g fill="#f59e0b" stroke="#b45309" stroke-width="1">
        <circle cx="172" cy="38" r="7"/><circle cx="182" cy="48" r="6"/><circle cx="170" cy="52" r="6"/>
      </g>
      <!-- Labels -->
      <g font-family="Inter,sans-serif" font-size="8.4" font-weight="600" fill="#1e293b">
        <line x1="184" y1="44" x2="198" y2="30" stroke="#b45309" stroke-dasharray="2,2"/><text x="201" y="33" fill="#92400e">Leydig Cells (LH → T)</text>
        <line x1="146" y1="78" x2="198" y2="66" stroke="#0f766e" stroke-dasharray="2,2"/><text x="201" y="69" fill="#0f766e">Sertoli Cells (FSH/BTB)</text>
        <line x1="144" y1="110" x2="198" y2="100" stroke="#6b21a8" stroke-dasharray="2,2"/><text x="201" y="103" fill="#581c87">Spermatogenic Cells</text>
        <line x1="28" y1="136" x2="198" y2="134" stroke="#475569" stroke-dasharray="2,2"/><text x="201" y="137">Tunica Albuginea</text>
      </g>
    </svg>`,
  },

  corpora_cavernosa: {
    title: 'Corpus Cavernosum — Erectile Sinusoids',
    stain: 'Masson Trichrome · 100×',
    caption: 'NO/cGMP relaxes trabecular smooth muscle → helicinal arteries flood sinusoids → expanding blood compresses subtunical emissary veins against Tunica Albuginea.',
    svg: `<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Corpus cavernosum histology">
      <rect width="320" height="150" rx="10" fill="#fbfdff"/>
      <!-- Thick Tunica Albuginea outer ring -->
      <rect x="12" y="14" width="176" height="18" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1.2"/>
      <!-- Compressed subtunical emissary vein -->
      <ellipse cx="96" cy="34" rx="22" ry="4.5" fill="#2563eb" opacity="0.85"/>
      <!-- Cavernous Trabeculae & Vascular Sinusoids -->
      <rect x="12" y="38" width="176" height="98" rx="5" fill="#f5d0d6" stroke="#9f1239" stroke-width="1"/>
      <ellipse cx="48" cy="68" rx="22" ry="15" fill="#b91c1c" opacity="0.34" stroke="#7f1d1d" stroke-width="1.2"/>
      <ellipse cx="102" cy="70" rx="24" ry="17" fill="#b91c1c" opacity="0.34" stroke="#7f1d1d" stroke-width="1.2"/>
      <ellipse cx="154" cy="68" rx="20" ry="15" fill="#b91c1c" opacity="0.34" stroke="#7f1d1d" stroke-width="1.2"/>
      <ellipse cx="68" cy="112" rx="28" ry="14" fill="#b91c1c" opacity="0.34" stroke="#7f1d1d" stroke-width="1.2"/>
      <ellipse cx="136" cy="112" rx="28" ry="14" fill="#b91c1c" opacity="0.34" stroke="#7f1d1d" stroke-width="1.2"/>
      <!-- Coiled Helicinal Artery -->
      <path d="M100 132 Q90 120 104 110 T96 90" stroke="#dc2626" stroke-width="3" fill="none"/>
      <g font-family="Inter,sans-serif" font-size="8.4" font-weight="600" fill="#1e293b">
        <line x1="188" y1="22" x2="202" y2="22" stroke="#475569" stroke-dasharray="2,2"/><text x="205" y="25">Tunica Albuginea</text>
        <line x1="118" y1="34" x2="202" y2="46" stroke="#2563eb" stroke-dasharray="2,2"/><text x="205" y="49" fill="#1d4ed8">Emissary Vein</text>
        <line x1="174" y1="70" x2="202" y2="82" stroke="#9f1239" stroke-dasharray="2,2"/><text x="205" y="85" fill="#881337">Cavernous Sinusoids</text>
        <line x1="104" y1="112" x2="202" y2="118" stroke="#dc2626" stroke-dasharray="2,2"/><text x="205" y="121" fill="#b91c1c">Helicinal Arteries</text>
      </g>
    </svg>`,
  },

  prostate: {
    title: 'Prostate Gland — Secretory Acini & Stroma',
    stain: 'H&E Schematic · 150×',
    caption: 'Tubuloalveolar glands (PSA-secreting luminal cells + basal cells) embedded in fibromuscular stroma; 70% prostate cancer arises in Peripheral Zone.',
    svg: `<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Prostate acini histology">
      <rect width="320" height="150" rx="10" fill="#fbfdff"/>
      <!-- Fibromuscular Stroma background -->
      <rect x="12" y="14" width="176" height="122" rx="8" fill="#fae5e8" stroke="#d49aa6" stroke-width="1"/>
      <!-- Acinus 1 (with corpora amylacea) -->
      <path d="M36 56 Q56 26 92 42 Q112 58 94 84 Q70 98 44 82 Z" fill="#ffffff" stroke="#7c3aed" stroke-width="4.5"/>
      <circle cx="70" cy="64" r="10" fill="#e879f9" opacity="0.55" stroke="#a21caf" stroke-width="1"/>
      <circle cx="70" cy="64" r="5" fill="none" stroke="#86198f" stroke-width="0.9"/>
      <!-- Acinus 2 -->
      <path d="M116 44 Q146 28 172 52 Q178 82 152 94 Q122 92 114 70 Z" fill="#ffffff" stroke="#7c3aed" stroke-width="4.5"/>
      <!-- Smooth muscle stroma fibers -->
      <path d="M24 114 Q70 106 116 116 T176 112" stroke="#be123c" stroke-width="2.2" fill="none" opacity="0.5"/>
      <path d="M24 126 Q70 118 116 128 T176 124" stroke="#be123c" stroke-width="2.2" fill="none" opacity="0.5"/>
      <g font-family="Inter,sans-serif" font-size="8.4" font-weight="600" fill="#1e293b">
        <line x1="168" y1="48" x2="200" y2="34" stroke="#6d28d9" stroke-dasharray="2,2"/><text x="203" y="37" fill="#5b21b6">Luminal Cells (PSA)</text>
        <line x1="80" y1="64" x2="200" y2="68" stroke="#a21caf" stroke-dasharray="2,2"/><text x="203" y="71" fill="#86198f">Corpora Amylacea</text>
        <line x1="158" y1="90" x2="200" y2="98" stroke="#475569" stroke-dasharray="2,2"/><text x="203" y="101">Basal Cell Layer</text>
        <line x1="176" y1="118" x2="200" y2="124" stroke="#be123c" stroke-dasharray="2,2"/><text x="203" y="127" fill="#9f1239">Fibromuscular Stroma</text>
      </g>
    </svg>`,
  },

  spermatic_cord: {
    title: 'Spermatic Cord — Counter-Current Heat Exchanger',
    stain: 'Cross-Section Schematic · 40×',
    caption: '3 fascial sleeves enclose the thick muscular Vas Deferens, Testicular Artery cooled to ~34.5°C by the Pampiniform Venous Plexus, & L1–L2 nerve.',
    svg: `<svg viewBox="0 0 320 156" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Spermatic cord cross-section">
      <rect width="320" height="156" rx="10" fill="#fbfdff"/>
      <!-- 3 Concentric Fascial Rings -->
      <circle cx="96" cy="78" r="64" fill="#f5efe0" stroke="#b49a6d" stroke-width="2.5"/>
      <circle cx="96" cy="78" r="55" fill="#f8d7da" stroke="#b91c1c" stroke-width="3.2" stroke-dasharray="8,3"/>
      <circle cx="96" cy="78" r="45" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
      <!-- Pampiniform venous plexus cluster -->
      <g fill="#2563eb" opacity="0.82" stroke="#1e3a8a" stroke-width="1">
        <circle cx="76" cy="58" r="8"/><circle cx="96" cy="52" r="9"/><circle cx="114" cy="60" r="8"/>
        <circle cx="72" cy="78" r="7"/><circle cx="118" cy="78" r="7"/>
      </g>
      <!-- Testicular Artery (center cooled by plexus!) -->
      <circle cx="95" cy="72" r="7.5" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.5"/>
      <!-- Muscular Vas Deferens -->
      <circle cx="96" cy="103" r="12" fill="#f3d6b3" stroke="#92400e" stroke-width="2.5"/>
      <circle cx="96" cy="103" r="3.5" fill="#ffffff" stroke="#92400e" stroke-width="1"/>
      <!-- Genitofemoral Nerve L1-L2 -->
      <circle cx="68" cy="96" r="4.5" fill="#eab308" stroke="#854d0e" stroke-width="1.2"/>
      <g font-family="Inter,sans-serif" font-size="8.4" font-weight="600" fill="#1e293b">
        <line x1="154" y1="36" x2="188" y2="26" stroke="#b91c1c" stroke-dasharray="2,2"/><text x="191" y="29" fill="#991b1b">3 Fasciae + Cremaster</text>
        <line x1="122" y1="58" x2="188" y2="56" stroke="#2563eb" stroke-dasharray="2,2"/><text x="191" y="59" fill="#1d4ed8">Pampiniform Plexus</text>
        <line x1="103" y1="72" x2="188" y2="82" stroke="#dc2626" stroke-dasharray="2,2"/><text x="191" y="85" fill="#b91c1c">Testicular Artery</text>
        <line x1="108" y1="103" x2="188" y2="108" stroke="#92400e" stroke-dasharray="2,2"/><text x="191" y="111" fill="#78350f">Vas Deferens (3 Muscle)</text>
        <line x1="72" y1="98" x2="188" y2="134" stroke="#a16207" stroke-dasharray="2,2"/><text x="191" y="137" fill="#854d0e">Genitofemoral N (L1–L2)</text>
      </g>
    </svg>`,
  },

  epididymis: {
    title: 'Epididymis — Pseudostratified Stereocilia',
    stain: 'H&E Schematic · 250×',
    caption: 'Tall principal cells with non-motile stereocilia reabsorb 90% of testicular fluid while smooth muscle propels maturing spermatozoa to Vas Deferens.',
    svg: `<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="Epididymis histology">
      <rect width="320" height="150" rx="10" fill="#fbfdff"/>
      <!-- Outer smooth muscle ring -->
      <circle cx="94" cy="75" r="58" fill="#fce7e8" stroke="#be123c" stroke-width="4"/>
      <!-- Tall principal columnar cells -->
      <circle cx="94" cy="75" r="46" fill="#ede9fe" stroke="#6d28d9" stroke-width="2"/>
      <!-- Stereocilia brush border -->
      <circle cx="94" cy="75" r="28" fill="#ffffff" stroke="#8b5cf6" stroke-width="5" stroke-dasharray="2,2"/>
      <!-- Stored Spermatozoa in lumen -->
      <path d="M84 70 Q94 64 104 72 M82 78 Q94 84 106 76 M88 84 Q96 76 102 84" stroke="#4338ca" stroke-width="1.5" fill="none"/>
      <g font-family="Inter,sans-serif" font-size="8.4" font-weight="600" fill="#1e293b">
        <line x1="146" y1="42" x2="184" y2="34" stroke="#be123c" stroke-dasharray="2,2"/><text x="187" y="37" fill="#9f1239">Peristaltic Smooth Muscle</text>
        <line x1="138" y1="68" x2="184" y2="68" stroke="#6d28d9" stroke-dasharray="2,2"/><text x="187" y="71" fill="#5b21b6">Principal + Basal Cells</text>
        <line x1="122" y1="78" x2="184" y2="100" stroke="#7c3aed" stroke-dasharray="2,2"/><text x="187" y="103" fill="#6d28d9">Tall Stereocilia Border</text>
        <line x1="102" y1="84" x2="184" y2="128" stroke="#4338ca" stroke-dasharray="2,2"/><text x="187" y="131" fill="#3730a3">Maturing Spermatozoa</text>
      </g>
    </svg>`,
  },

  bxo: {
    title: 'BXO / Lichen Sclerosus — Pathological Scarring',
    stain: 'H&E Biopsy · 100×',
    caption: 'Classic triad: hyperkeratosis + atrophic epidermis (lost rete ridges), pale homogenized papillary dermal collagen band, & deep T-cell band infiltrate.',
    svg: `<svg viewBox="0 0 320 154" xmlns="http://www.w3.org/2000/svg" class="histo-svg" role="img" aria-label="BXO lichen sclerosus histopathology">
      <rect width="320" height="154" rx="10" fill="#fbfdff"/>
      <!-- Hyperkeratosis (thick flaky keratin) -->
      <rect x="12" y="14" width="174" height="18" rx="3" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>
      <path d="M16 20 L182 20 M16 26 L182 26" stroke="#94a3b8" stroke-width="1"/>
      <!-- Flattened atrophic epidermis (NO rete ridges!) -->
      <rect x="12" y="32" width="174" height="11" fill="#e9d5ff" stroke="#7e22ce" stroke-width="1"/>
      <!-- Homogenized pale hyalinized collagen zone (porcelain scarring!) -->
      <rect x="12" y="43" width="174" height="44" fill="#fdf2f8" stroke="#ec4899" stroke-width="1"/>
      <text x="99" y="69" text-anchor="middle" font-family="Inter,sans-serif" font-size="8" font-weight="600" fill="#be185d">Homogenized Hyalinized Collagen</text>
      <!-- Deep Band-Like T-Lymphocytic Infiltrate -->
      <rect x="12" y="87" width="174" height="24" fill="#ddd6fe" stroke="#5b21b6" stroke-width="1"/>
      <g fill="#4c1d95">
        <circle cx="24" cy="96" r="2.8"/><circle cx="36" cy="102" r="2.8"/><circle cx="48" cy="95" r="2.8"/><circle cx="62" cy="101" r="2.8"/>
        <circle cx="76" cy="96" r="2.8"/><circle cx="90" cy="102" r="2.8"/><circle cx="104" cy="95" r="2.8"/><circle cx="118" cy="101" r="2.8"/>
        <circle cx="132" cy="96" r="2.8"/><circle cx="146" cy="102" r="2.8"/><circle cx="160" cy="95" r="2.8"/><circle cx="174" cy="101" r="2.8"/>
      </g>
      <!-- Deep Reticular Dermis -->
      <rect x="12" y="111" width="174" height="28" rx="3" fill="#fce7f3" stroke="#db2777" stroke-width="0.8"/>
      <g font-family="Inter,sans-serif" font-size="8.2" font-weight="600" fill="#1e293b">
        <line x1="186" y1="22" x2="198" y2="22" stroke="#64748b" stroke-dasharray="2,2"/><text x="201" y="25">Hyperkeratosis</text>
        <line x1="186" y1="38" x2="198" y2="44" stroke="#7e22ce" stroke-dasharray="2,2"/><text x="201" y="47" fill="#6b21a8">Atrophic Epidermis</text>
        <line x1="186" y1="65" x2="198" y2="70" stroke="#db2777" stroke-dasharray="2,2"/><text x="201" y="73" fill="#be185d">Porcelain Sclerosis</text>
        <line x1="186" y1="99" x2="198" y2="100" stroke="#4c1d95" stroke-dasharray="2,2"/><text x="201" y="103" fill="#4c1d95">Band T-Cell Infiltrate</text>
        <text x="201" y="128" font-size="7.5" fill="#9f1239">NHS: Full Circumcision</text>
        <text x="201" y="138" font-size="7.5" fill="#9f1239">+ Histology Biopsy</text>
      </g>
    </svg>`,
  },
};

export function renderHistologyCard(key) {
  const mapKey =
    key === 'corpus_spongiosum' || key === 'urethra'
      ? 'glans'
      : key === 'dorsal_nvb'
        ? 'corpora_cavernosa'
        : key;
  const diag = HISTOLOGY_DIAGRAMS[mapKey];
  if (!diag) return '';
  return `
    <div class="histo-svg-card">
      <div class="histo-svg-head">
        <span>🔬 ${diag.title}</span>
        <span class="histo-stain">${diag.stain}</span>
      </div>
      ${diag.svg}
      <p class="histo-svg-cap">${diag.caption}</p>
    </div>
  `;
}
