const fs = require('fs');
const path = require('path');
const sharp = require('../../server/node_modules/sharp');

/**
 * Creates high-fidelity 3D studio-rendered jewelry artwork
 * with multi-stop metallic shaders, faceted gemstone refraction,
 * soft studio lighting, ambient occlusion, and natural linen textures.
 */
function createJewelrySvg({ category, metalType, stoneType, motif, name, element }) {
  // Enhanced metallic palettes with realistic anisotropic specular stops
  const metalGradients = {
    gold24k: {
      id: 'gold24k',
      stops: `
        <stop offset="0%" stop-color="#FFF5B8" />
        <stop offset="20%" stop-color="#FFDF40" />
        <stop offset="45%" stop-color="#EAA000" />
        <stop offset="65%" stop-color="#FFF0A0" />
        <stop offset="85%" stop-color="#C78000" />
        <stop offset="100%" stop-color="#7A4C00" />
      `
    },
    gold18k: {
      id: 'gold18k',
      stops: `
        <stop offset="0%" stop-color="#FFF8D6" />
        <stop offset="25%" stop-color="#F2D06B" />
        <stop offset="50%" stop-color="#CFA132" />
        <stop offset="70%" stop-color="#FFF1B8" />
        <stop offset="90%" stop-color="#9C731A" />
        <stop offset="100%" stop-color="#6B4D0D" />
      `
    },
    gold14k: {
      id: 'gold14k',
      stops: `
        <stop offset="0%" stop-color="#FFFBEB" />
        <stop offset="30%" stop-color="#E6C875" />
        <stop offset="55%" stop-color="#BA983E" />
        <stop offset="75%" stop-color="#FFF2C4" />
        <stop offset="90%" stop-color="#8F7124" />
        <stop offset="100%" stop-color="#5E4711" />
      `
    },
    rosegold: {
      id: 'rosegold',
      stops: `
        <stop offset="0%" stop-color="#FFEBE6" />
        <stop offset="25%" stop-color="#F0ABA0" />
        <stop offset="50%" stop-color="#D97A6C" />
        <stop offset="75%" stop-color="#FFDFD9" />
        <stop offset="90%" stop-color="#9C4436" />
        <stop offset="100%" stop-color="#6B291E" />
      `
    },
    silver925: {
      id: 'silver925',
      stops: `
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="20%" stop-color="#E2E8F0" />
        <stop offset="45%" stop-color="#94A3B8" />
        <stop offset="65%" stop-color="#F8FAFC" />
        <stop offset="85%" stop-color="#64748B" />
        <stop offset="100%" stop-color="#334155" />
      `
    }
  };

  // High-refraction gemstone gradients
  const stoneGradients = {
    jade: {
      id: 'jade',
      stops: `
        <stop offset="0%" stop-color="#6EE7B7" />
        <stop offset="30%" stop-color="#10B981" />
        <stop offset="65%" stop-color="#047857" />
        <stop offset="100%" stop-color="#064E3B" />
      `
    },
    ruby: {
      id: 'ruby',
      stops: `
        <stop offset="0%" stop-color="#FDA4AF" />
        <stop offset="25%" stop-color="#E11D48" />
        <stop offset="65%" stop-color="#9F1239" />
        <stop offset="100%" stop-color="#4C0519" />
      `
    },
    sapphire: {
      id: 'sapphire',
      stops: `
        <stop offset="0%" stop-color="#93C5FD" />
        <stop offset="30%" stop-color="#2563EB" />
        <stop offset="65%" stop-color="#1E40AF" />
        <stop offset="100%" stop-color="#172554" />
      `
    },
    citrine: {
      id: 'citrine',
      stops: `
        <stop offset="0%" stop-color="#FEF08A" />
        <stop offset="30%" stop-color="#EAB308" />
        <stop offset="65%" stop-color="#CA8A04" />
        <stop offset="100%" stop-color="#713F12" />
      `
    },
    pearl: {
      id: 'pearl',
      stops: `
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="35%" stop-color="#F8FAFC" />
        <stop offset="65%" stop-color="#E2E8F0" />
        <stop offset="85%" stop-color="#F1F5F9" />
        <stop offset="100%" stop-color="#CBD5E1" />
      `
    },
    obsidian: {
      id: 'obsidian',
      stops: `
        <stop offset="0%" stop-color="#475569" />
        <stop offset="25%" stop-color="#1E293B" />
        <stop offset="70%" stop-color="#0F172A" />
        <stop offset="100%" stop-color="#020617" />
      `
    },
    rosequartz: {
      id: 'rosequartz',
      stops: `
        <stop offset="0%" stop-color="#FCE7F3" />
        <stop offset="35%" stop-color="#F472B6" />
        <stop offset="70%" stop-color="#DB2777" />
        <stop offset="100%" stop-color="#831843" />
      `
    },
    amethyst: {
      id: 'amethyst',
      stops: `
        <stop offset="0%" stop-color="#E9D5FF" />
        <stop offset="30%" stop-color="#A855F7" />
        <stop offset="65%" stop-color="#7E22CE" />
        <stop offset="100%" stop-color="#3B0764" />
      `
    },
    aquamarine: {
      id: 'aquamarine',
      stops: `
        <stop offset="0%" stop-color="#BAE6FD" />
        <stop offset="35%" stop-color="#38BDF8" />
        <stop offset="70%" stop-color="#0284C7" />
        <stop offset="100%" stop-color="#075985" />
      `
    },
    clearquartz: {
      id: 'clearquartz',
      stops: `
        <stop offset="0%" stop-color="#FFFFFF" />
        <stop offset="30%" stop-color="#F8FAFC" />
        <stop offset="65%" stop-color="#CBD5E1" />
        <stop offset="100%" stop-color="#64748B" />
      `
    },
    tigereye: {
      id: 'tigereye',
      stops: `
        <stop offset="0%" stop-color="#FEF08A" />
        <stop offset="30%" stop-color="#D97706" />
        <stop offset="60%" stop-color="#92400E" />
        <stop offset="85%" stop-color="#FBBF24" />
        <stop offset="100%" stop-color="#451A03" />
      `
    }
  };

  const selectedMetal = metalGradients[metalType] || metalGradients.gold18k;
  const selectedStone = stoneGradients[stoneType] || stoneGradients.jade;

  // Visual element based on category and motif
  let jewelryVisual = '';

  if (category === 'nhan') {
    // 3D Perspective Ring
    jewelryVisual = `
      <!-- Ring Shadow with Depth Layers -->
      <ellipse cx="600" cy="850" rx="300" ry="50" fill="rgba(40, 25, 15, 0.14)" filter="url(#shadowBlur)" />
      <ellipse cx="600" cy="840" rx="220" ry="32" fill="rgba(40, 25, 15, 0.22)" filter="url(#contactBlur)" />

      <!-- Ring Band Outer Shading -->
      <ellipse cx="600" cy="650" rx="270" ry="180" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="48" filter="url(#dropShadow)" />
      
      <!-- Inner Band Hole Shadow & Polish -->
      <ellipse cx="600" cy="660" rx="230" ry="145" fill="none" stroke="rgba(20, 10, 5, 0.4)" stroke-width="14" />
      <ellipse cx="600" cy="640" rx="245" ry="160" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="8" />

      <!-- Crown & Stone Setting -->
      <g transform="translate(600, 480)">
        ${motif === 'flower' ? `
          <!-- 3D Blooming Apricot Blossom (Hoa Mai) with Citrine Core -->
          <ellipse cx="0" cy="20" rx="110" ry="35" fill="rgba(40, 25, 15, 0.3)" filter="url(#contactBlur)" />
          
          <!-- Outer 5 Petals with Gold Shading -->
          ${[0, 72, 144, 216, 288].map(deg => {
            const rad = (deg * Math.PI) / 180;
            const px = Math.round(75 * Math.sin(rad));
            const py = Math.round(-75 * Math.cos(rad));
            return `
              <g transform="translate(${px}, ${py}) rotate(${deg})">
                <path d="M 0 0 C -45 -50 -35 -90 0 -95 C 35 -90 45 -50 0 0 Z" fill="url(#${selectedMetal.id})" stroke="#9C731A" stroke-width="2" filter="url(#dropShadow)" />
                <path d="M 0 -15 C -20 -45 -15 -75 0 -80 C 15 -75 20 -45 0 -15 Z" fill="#FFEAA0" fill-opacity="0.4" />
                <line x1="0" y1="-10" x2="0" y2="-75" stroke="#9C731A" stroke-width="3" />
              </g>
            `;
          }).join('')}

          <!-- Central Sparkling Citrine Gemstone with Facets -->
          <circle cx="0" cy="0" r="46" fill="url(#citrine)" filter="url(#dropShadow)" />
          <polygon points="0,-42 28,-28 42,0 28,28 0,42 -28,28 -42,0 -28,-28" fill="none" stroke="#FEF08A" stroke-width="2.5" />
          <polygon points="0,-25 18,-18 25,0 18,18 0,25 -18,18 -25,0 -18,-18" fill="#FFFBEB" fill-opacity="0.5" />
          <polygon points="0,-42 0,-25 18,-18 28,-28" fill="#FFFFFF" fill-opacity="0.6" />
          <polygon points="42,0 25,0 18,18 28,28" fill="#FEF08A" fill-opacity="0.4" />
          <polygon points="-42,0 -25,0 -18,-18 -28,-28" fill="#FFFDEB" fill-opacity="0.5" />
          <circle cx="-12" cy="-14" r="8" fill="#FFFFFF" fill-opacity="0.8" filter="url(#contactBlur)" />
        ` : motif === 'infinity' ? `
          <!-- Continuous 3D Endless Knot in Platinum / Silver -->
          <ellipse cx="0" cy="15" rx="100" ry="30" fill="rgba(30, 40, 50, 0.25)" filter="url(#contactBlur)" />
          
          <!-- Outer Shadow Tube -->
          <path d="M -75 -15 C -45 -65 45 45 75 -15 C 45 -65 -45 45 -75 -15 Z" fill="none" stroke="rgba(15, 23, 42, 0.3)" stroke-width="36" filter="url(#contactBlur)" />
          
          <!-- Tubular Silver Body -->
          <path d="M -75 -15 C -45 -65 45 45 75 -15 C 45 -65 -45 45 -75 -15 Z" fill="none" stroke="url(#silver925)" stroke-width="30" />
          
          <!-- Specular Light Reflection Streak -->
          <path d="M -75 -18 C -45 -68 45 42 75 -18 C 45 -68 -45 42 -75 -18 Z" fill="none" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="6" />
          
          <!-- Micropavé Accent Stones -->
          <circle cx="0" cy="-5" r="5" fill="#FFFFFF" filter="url(#dropShadow)" />
          <circle cx="-25" cy="-15" r="4.5" fill="#FFFFFF" />
          <circle cx="25" cy="-15" r="4.5" fill="#FFFFFF" />
        ` : motif === 'ruby_jade' ? `
          <!-- Signet Ring with Green Jade Center & Flanking Rubies -->
          <path d="M -90 20 L -60 -40 L 60 -40 L 90 20 Z" fill="url(#${selectedMetal.id})" filter="url(#dropShadow)" />
          
          <!-- Central Cabochon Nephrite Jade -->
          <ellipse cx="0" cy="-20" rx="55" ry="65" fill="url(#jade)" filter="url(#dropShadow)" />
          <ellipse cx="-15" cy="-35" rx="25" ry="32" fill="#FFFFFF" fill-opacity="0.4" />
          
          <!-- Left Ruby Accent -->
          <circle cx="-75" cy="-15" r="20" fill="url(#ruby)" filter="url(#dropShadow)" />
          <ellipse cx="-80" cy="-20" rx="8" ry="10" fill="#FFFFFF" fill-opacity="0.5" />
          <circle cx="-75" cy="-15" r="20" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="4" />
          
          <!-- Right Ruby Accent -->
          <circle cx="75" cy="-15" r="20" fill="url(#ruby)" filter="url(#dropShadow)" />
          <ellipse cx="70" cy="-20" rx="8" ry="10" fill="#FFFFFF" fill-opacity="0.5" />
          <circle cx="75" cy="-15" r="20" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="4" />
        ` : `
          <!-- Solitaire Setting with Faceted Gemstone -->
          <ellipse cx="0" cy="20" rx="80" ry="30" fill="rgba(40, 25, 15, 0.3)" filter="url(#contactBlur)" />
          <path d="M -70 15 L -45 -35 L 45 -35 L 70 15 Z" fill="url(#${selectedMetal.id})" />
          <ellipse cx="0" cy="-30" rx="65" ry="75" fill="url(#${selectedStone.id})" filter="url(#dropShadow)" />
          <ellipse cx="-15" cy="-50" rx="28" ry="35" fill="#FFFFFF" fill-opacity="0.45" />
          <!-- 4 Gold Prongs -->
          <circle cx="-55" cy="-80" r="9" fill="url(#${selectedMetal.id})" />
          <circle cx="55" cy="-80" r="9" fill="url(#${selectedMetal.id})" />
          <circle cx="-65" cy="10" r="9" fill="url(#${selectedMetal.id})" />
          <circle cx="65" cy="10" r="9" fill="url(#${selectedMetal.id})" />
        `}
      </g>
    `;
  } else if (category === 'daychuyen') {
    // 3D Elegant Necklace with Natural Drape
    jewelryVisual = `
      <!-- Natural Catenary Chain Shadow -->
      <path d="M 280 180 Q 600 780 920 180" fill="none" stroke="rgba(40, 25, 15, 0.16)" stroke-width="22" filter="url(#shadowBlur)" />
      <ellipse cx="600" cy="740" rx="160" ry="40" fill="rgba(40, 25, 15, 0.24)" filter="url(#shadowBlur)" />

      <!-- Sparkling Micro-Cable Chain Links -->
      <path d="M 280 160 Q 600 760 920 160" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="12" stroke-linecap="round" />
      <path d="M 280 160 Q 600 760 920 160" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="4" stroke-dasharray="10 8" />

      <!-- Center Pendant Assembly -->
      <g transform="translate(600, 680)">
        ${motif === 'heart' ? `
          <!-- Interlocking Double Hearts with Ruby Centerpiece -->
          <ellipse cx="0" cy="60" rx="90" ry="25" fill="rgba(40, 25, 15, 0.28)" filter="url(#contactBlur)" />
          
          <!-- Outer Sculpted Gold Heart -->
          <path d="M 0 85 C -130 -20 -80 -80 0 -40 C 80 -80 130 -20 0 85 Z" fill="url(#${selectedMetal.id})" filter="url(#dropShadow)" />
          <path d="M 0 65 C -90 -10 -55 -55 0 -25 C 55 -55 90 -10 0 65 Z" fill="#2E100D" />
          
          <!-- Inner Faceted Teardrop Ruby -->
          <path d="M 0 55 C -65 -5 -40 -40 0 -15 C 40 -40 65 -5 0 55 Z" fill="url(#ruby)" filter="url(#dropShadow)" />
          <polygon points="0,-15 15,10 0,45 -15,10" fill="#FFFFFF" fill-opacity="0.35" />
          <ellipse cx="-12" cy="0" rx="10" ry="16" fill="#FFFFFF" fill-opacity="0.5" />
          <circle cx="0" cy="-60" r="14" fill="url(#${selectedMetal.id})" />
          <circle cx="0" cy="-60" r="7" fill="#FFFFFF" />
        ` : motif === 'coin' || name.includes('An Nhiên') ? `
          <!-- Polished Silver Circular Medallion with Calligraphy "An" -->
          <ellipse cx="0" cy="50" rx="90" ry="25" fill="rgba(20, 30, 45, 0.25)" filter="url(#contactBlur)" />
          
          <!-- Outer Beveled Rim -->
          <circle cx="0" cy="0" r="85" fill="url(#silver925)" filter="url(#dropShadow)" />
          <circle cx="0" cy="0" r="72" fill="#F1F5F9" />
          <circle cx="0" cy="0" r="72" fill="none" stroke="#CBD5E1" stroke-width="4" />
          <circle cx="0" cy="0" r="83" fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="4" />
          
          <!-- Engraved Calligraphy "An" (Bình An / An Nhiên) -->
          <text x="0" y="24" font-family="'Times New Roman', serif" font-size="64" font-weight="bold" fill="#334155" text-anchor="middle" filter="url(#dropShadow)">An</text>
          
          <!-- Pendant Bail Connector -->
          <rect x="-10" y="-115" width="20" height="36" rx="8" fill="url(#silver925)" filter="url(#dropShadow)" />
          <circle cx="0" cy="-100" r="5" fill="#64748B" />
        ` : `
          <!-- Teardrop Solitaire Gemstone -->
          <ellipse cx="0" cy="50" rx="75" ry="22" fill="rgba(40, 25, 15, 0.25)" filter="url(#contactBlur)" />
          <path d="M 0 -80 C 60 -10 60 40 0 70 C -60 40 -60 -10 0 -80 Z" fill="url(#${selectedStone.id})" filter="url(#dropShadow)" />
          <ellipse cx="-15" cy="0" rx="20" ry="35" fill="#FFFFFF" fill-opacity="0.45" />
          <circle cx="0" cy="-90" r="12" fill="url(#${selectedMetal.id})" />
        `}
      </g>
    `;
  } else if (category === 'bongtai') {
    // Pair of Luxury Earrings with Realistic Depth
    jewelryVisual = `
      <!-- Left & Right Drop Shadows -->
      <ellipse cx="430" cy="780" rx="120" ry="35" fill="rgba(40, 25, 15, 0.2)" filter="url(#shadowBlur)" />
      <ellipse cx="770" cy="780" rx="120" ry="35" fill="rgba(40, 25, 15, 0.2)" filter="url(#shadowBlur)" />

      <!-- Left Earring -->
      <g transform="translate(430, 540)">
        <!-- 18K Gold Huggie Hoop -->
        <path d="M 0 -130 C 40 -130 50 -70 20 -30 L 0 0" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="14" stroke-linecap="round" filter="url(#dropShadow)" />
        <path d="M 0 -130 C 40 -130 50 -70 20 -30 L 0 0" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="4" stroke-linecap="round" />
        
        <!-- Pavé Diamond Cap -->
        <path d="M -30 10 Q 0 -10 30 10 L 25 35 Q 0 25 -25 35 Z" fill="url(#${selectedMetal.id})" filter="url(#dropShadow)" />
        <circle cx="-16" cy="16" r="4" fill="#FFFFFF" />
        <circle cx="0" cy="12" r="4.5" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="4" fill="#FFFFFF" />

        <!-- 3D Spherical Akoya Pearl / Gemstone -->
        <circle cx="0" cy="95" r="75" fill="url(#pearl)" filter="url(#dropShadow)" />
        <ellipse cx="-22" cy="70" rx="30" ry="22" fill="#FFFFFF" fill-opacity="0.65" />
        <ellipse cx="-15" cy="65" rx="12" ry="8" fill="#FFFFFF" fill-opacity="0.85" />
        <ellipse cx="25" cy="125" rx="35" ry="15" fill="#E2E8F0" fill-opacity="0.4" />
      </g>

      <!-- Right Earring -->
      <g transform="translate(770, 540)">
        <path d="M 0 -130 C 40 -130 50 -70 20 -30 L 0 0" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="14" stroke-linecap="round" filter="url(#dropShadow)" />
        <path d="M 0 -130 C 40 -130 50 -70 20 -30 L 0 0" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="4" stroke-linecap="round" />
        
        <path d="M -30 10 Q 0 -10 30 10 L 25 35 Q 0 25 -25 35 Z" fill="url(#${selectedMetal.id})" filter="url(#dropShadow)" />
        <circle cx="-16" cy="16" r="4" fill="#FFFFFF" />
        <circle cx="0" cy="12" r="4.5" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="4" fill="#FFFFFF" />

        <circle cx="0" cy="95" r="75" fill="url(#pearl)" filter="url(#dropShadow)" />
        <ellipse cx="-22" cy="70" rx="30" ry="22" fill="#FFFFFF" fill-opacity="0.65" />
        <ellipse cx="-15" cy="65" rx="12" ry="8" fill="#FFFFFF" fill-opacity="0.85" />
        <ellipse cx="25" cy="125" rx="35" ry="15" fill="#E2E8F0" fill-opacity="0.4" />
      </g>
    `;
  } else if (category === 'lactay') {
    // 3D Chain Bracelet with Detailed Charms
    jewelryVisual = `
      <!-- Soft Shadow Ring -->
      <ellipse cx="600" cy="660" rx="300" ry="140" fill="none" stroke="rgba(40, 25, 15, 0.18)" stroke-width="36" filter="url(#shadowBlur)" />
      
      <!-- Intertwined Cable Link Bracelet -->
      <ellipse cx="600" cy="590" rx="280" ry="140" fill="none" stroke="url(#${selectedMetal.id})" stroke-width="18" />
      <ellipse cx="600" cy="590" rx="280" ry="140" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="6" stroke-dasharray="14 12" />

      <!-- Centerpiece / Charms -->
      <g transform="translate(600, 725)">
        <ellipse cx="0" cy="25" rx="65" ry="20" fill="rgba(40, 25, 15, 0.28)" filter="url(#contactBlur)" />
        ${motif === 'heart' || name.includes('Khóa Trái Tim') ? `
          <!-- Filigree Silver Heart Padlock Charm with Nephrite Accent -->
          <path d="M 0 35 C -55 -15 -35 -50 0 -20 C 35 -50 55 -15 0 35 Z" fill="url(#silver925)" filter="url(#dropShadow)" />
          <path d="M 0 25 C -40 -10 -25 -35 0 -15 C 25 -35 40 -10 0 25 Z" fill="url(#jade)" />
          <!-- Shackle Loop -->
          <path d="M -20 -20 C -20 -55 20 -55 20 -20" fill="none" stroke="url(#silver925)" stroke-width="10" stroke-linecap="round" />
          <circle cx="0" cy="5" r="4" fill="#1E293B" />
          <rect x="-2" y="5" width="4" height="8" fill="#1E293B" />
        ` : motif === 'clover' ? `
          <!-- 4-Leaf Clover in Nephrite Jade and Gold -->
          <g transform="scale(1.3)">
            <circle cx="-16" cy="-16" r="20" fill="url(#jade)" filter="url(#dropShadow)" />
            <circle cx="16" cy="-16" r="20" fill="url(#jade)" filter="url(#dropShadow)" />
            <circle cx="-16" cy="16" r="20" fill="url(#jade)" filter="url(#dropShadow)" />
            <circle cx="16" cy="16" r="20" fill="url(#jade)" filter="url(#dropShadow)" />
            <circle cx="0" cy="0" r="12" fill="url(#${selectedMetal.id})" />
            <circle cx="0" cy="0" r="6" fill="#FFFFFF" fill-opacity="0.6" />
          </g>
        ` : `
          <!-- Celestial Moon & Star Charms -->
          <g transform="translate(-50, 0)">
            <path d="M 0 -30 A 25 25 0 0 0 0 30 A 20 20 0 0 1 0 -30 Z" fill="url(#silver925)" filter="url(#dropShadow)" />
            <circle cx="3" cy="0" r="3" fill="#FFFFFF" />
          </g>
          <g transform="translate(0, 0)">
            <!-- 6-Pointed Star -->
            <polygon points="0,-32 8,-12 30,-12 14,3 22,24 0,11 -22,24 -14,3 -30,-12 -8,-12" fill="url(#silver925)" filter="url(#dropShadow)" />
            <circle cx="0" cy="0" r="6" fill="url(#aquamarine)" />
          </g>
          <g transform="translate(50, 0)">
            <!-- Spiral Galaxy Sphere -->
            <circle cx="0" cy="0" r="18" fill="url(#silver925)" filter="url(#dropShadow)" />
            <circle cx="0" cy="0" r="10" fill="#FFFFFF" fill-opacity="0.7" />
          </g>
        `}
      </g>
    `;
  } else if (category === 'vongtay') {
    // 3D Spherical Beaded Gemstone Bracelet
    const isAmethyst = name.includes('Thạch Anh Tím');
    const isRutile = name.includes('Thạch Anh Tóc Vàng') || stoneType === 'tigereye';
    const activeStone = isAmethyst ? 'amethyst' : isRutile ? 'tigereye' : (stoneGradients[stoneType] ? stoneType : 'jade');

    jewelryVisual = `
      <!-- Bracelet Contact Shadow -->
      <ellipse cx="600" cy="680" rx="300" ry="160" fill="none" stroke="rgba(30, 20, 10, 0.2)" stroke-width="60" filter="url(#shadowBlur)" />
      <ellipse cx="600" cy="670" rx="220" ry="110" fill="rgba(30, 20, 10, 0.28)" filter="url(#contactBlur)" />

      <!-- Elastic Cord -->
      <ellipse cx="600" cy="590" rx="280" ry="145" fill="none" stroke="#D1D5DB" stroke-width="4" />

      <!-- 22 Realistic 3D Beads along elliptical path -->
      <g id="beads">
        ${[0, 16.36, 32.72, 49.08, 65.44, 81.8, 98.16, 114.52, 130.88, 147.24, 163.6, 180, 196.36, 212.72, 229.08, 245.44, 261.8, 278.16, 294.52, 310.88, 327.24, 343.6].map((deg, i) => {
          const rad = (deg * Math.PI) / 180;
          const cx = Math.round(600 + 280 * Math.cos(rad));
          const cy = Math.round(590 + 145 * Math.sin(rad));
          const isSilverBead = i === 5 || i === 11 || i === 17;
          const fillGrad = isSilverBead ? selectedMetal.id : activeStone;
          const r = isSilverBead ? 22 : 27;
          return `
            <g transform="translate(${cx}, ${cy})">
              <!-- Bead Ambient Drop Shadow -->
              <circle cx="0" cy="6" r="${r}" fill="rgba(20, 15, 10, 0.25)" filter="url(#contactBlur)" />
              <!-- 3D Shaded Sphere -->
              <circle cx="0" cy="0" r="${r}" fill="url(#${fillGrad})" filter="url(#dropShadow)" />
              <!-- Surface Glaze Specular Highlight -->
              <ellipse cx="${-r * 0.3}" cy="${-r * 0.35}" rx="${r * 0.45}" ry="${r * 0.3}" fill="#FFFFFF" fill-opacity="0.6" />
              <circle cx="${-r * 0.25}" cy="${-r * 0.3}" r="${r * 0.15}" fill="#FFFFFF" fill-opacity="0.9" />
              <!-- Bottom Reflected Ambient Rim Light -->
              <ellipse cx="${r * 0.2}" cy="${r * 0.4}" rx="${r * 0.45}" ry="${r * 0.2}" fill="#FFFFFF" fill-opacity="0.25" />
            </g>
          `;
        }).join('')}
      </g>

      <!-- Front Focal Lotus / Silver Charm -->
      <g transform="translate(600, 745)">
        <ellipse cx="0" cy="20" rx="55" ry="18" fill="rgba(30, 20, 10, 0.35)" filter="url(#contactBlur)" />
        <circle cx="0" cy="0" r="34" fill="url(#${selectedMetal.id})" filter="url(#dropShadow)" />
        <circle cx="0" cy="0" r="26" fill="url(#${activeStone})" />
        <ellipse cx="-8" cy="-8" rx="12" ry="8" fill="#FFFFFF" fill-opacity="0.6" />
        <circle cx="0" cy="0" r="34" fill="none" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3" />
      </g>
    `;
  } else {
    // qua-tang: Luxury Open Presentation Gift Box with Jewelry on Velvet Silk
    const isCouple = name.includes('Cặp Đôi');
    const isBirthday = name.includes('Sinh Nhật');

    jewelryVisual = `
      <!-- Deep 3D Box Shadow with Floor Ambient Spread -->
      <rect x="220" y="300" width="760" height="600" rx="36" fill="rgba(30, 15, 10, 0.25)" filter="url(#shadowBlur)" />
      <rect x="240" y="320" width="720" height="560" rx="28" fill="rgba(30, 15, 10, 0.35)" filter="url(#contactBlur)" />

      <!-- Lacquered Mahogany / Piano Black Box Base -->
      <rect x="250" y="280" width="700" height="520" rx="24" fill="#2E0E0A" stroke="url(#gold18k)" stroke-width="12" filter="url(#dropShadow)" />
      
      <!-- Inner Gold Foil Border Inlay -->
      <rect x="275" y="305" width="650" height="470" rx="16" fill="none" stroke="url(#gold24k)" stroke-width="4" stroke-opacity="0.75" />

      <!-- Champagne Satin / Plush Black Velvet Interior Lining -->
      <rect x="290" y="320" width="620" height="440" rx="12" fill="${isBirthday ? '#0F172A' : '#FDFBF7'}" filter="url(#dropShadow)" />
      
      <!-- Velvet Cushion Creases & Shading -->
      <ellipse cx="600" cy="540" rx="240" ry="140" fill="${isBirthday ? '#020617' : '#F5EEDB'}" filter="url(#contactBlur)" />
      <ellipse cx="600" cy="540" rx="220" ry="125" fill="none" stroke="url(#gold18k)" stroke-width="4" stroke-opacity="0.5" />

      <!-- Jewelry Pieces Displayed on Cushion -->
      ${isCouple ? `
        <!-- Couple's Two Bracelets Intertwined: Black Obsidian & White Pearl -->
        <!-- Black Obsidian Bracelet -->
        <g transform="translate(530, 520)">
          <ellipse cx="0" cy="30" rx="120" ry="70" fill="none" stroke="rgba(0,0,0,0.3)" stroke-width="25" filter="url(#contactBlur)" />
          <ellipse cx="0" cy="0" rx="110" ry="65" fill="none" stroke="url(#obsidian)" stroke-width="28" filter="url(#dropShadow)" />
          <ellipse cx="0" cy="0" rx="110" ry="65" fill="none" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="6" stroke-dasharray="16 14" />
        </g>
        <!-- White Pearl Bracelet -->
        <g transform="translate(670, 560)">
          <ellipse cx="0" cy="30" rx="120" ry="70" fill="none" stroke="rgba(0,0,0,0.2)" stroke-width="25" filter="url(#contactBlur)" />
          <ellipse cx="0" cy="0" rx="110" ry="65" fill="none" stroke="url(#pearl)" stroke-width="28" filter="url(#dropShadow)" />
          <ellipse cx="0" cy="0" rx="110" ry="65" fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="6" stroke-dasharray="16 14" />
        </g>
      ` : isBirthday ? `
        <!-- 7-Bead Amethyst Bracelet on Black Velvet -->
        <g transform="translate(600, 535)">
          <ellipse cx="0" cy="40" rx="180" ry="90" fill="none" stroke="rgba(0,0,0,0.5)" stroke-width="30" filter="url(#contactBlur)" />
          <ellipse cx="0" cy="0" rx="170" ry="85" fill="none" stroke="url(#amethyst)" stroke-width="32" filter="url(#dropShadow)" />
          <!-- 7 Highlighted Faceted Stones -->
          ${[-120, -80, -40, 0, 40, 80, 120].map((x, idx) => `
            <circle cx="${x}" cy="${Math.round(40 * Math.sin((idx + 1) * 0.4))}" r="22" fill="url(#amethyst)" filter="url(#dropShadow)" />
            <ellipse cx="${x - 6}" cy="${Math.round(40 * Math.sin((idx + 1) * 0.4)) - 6}" rx="8" ry="6" fill="#FFFFFF" fill-opacity="0.75" />
          `).join('')}
        </g>
      ` : `
        <!-- Gold Ring & Nephrite Jade Bangle Gift Set -->
        <g transform="translate(520, 540)">
          <!-- Nephrite Jade Bangle -->
          <ellipse cx="0" cy="20" rx="110" ry="60" fill="none" stroke="rgba(0,0,0,0.3)" stroke-width="35" filter="url(#contactBlur)" />
          <ellipse cx="0" cy="0" rx="100" ry="55" fill="none" stroke="url(#jade)" stroke-width="36" filter="url(#dropShadow)" />
          <ellipse cx="0" cy="0" rx="100" ry="55" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="8" stroke-dasharray="24 16" />
        </g>
        <g transform="translate(690, 520)">
          <!-- 10K Gold Ring Standing in Slot -->
          <ellipse cx="0" cy="25" rx="55" ry="18" fill="rgba(0,0,0,0.4)" filter="url(#contactBlur)" />
          <circle cx="0" cy="-10" r="48" fill="none" stroke="url(#gold18k)" stroke-width="18" filter="url(#dropShadow)" />
          <circle cx="0" cy="-10" r="48" fill="none" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="4" />
          <circle cx="0" cy="-55" r="16" fill="url(#ruby)" filter="url(#dropShadow)" />
        </g>
      `}

      <!-- Golden Brand Metal Seal & Ribbon -->
      <g transform="translate(600, 275)">
        <rect x="-30" y="-35" width="60" height="70" rx="6" fill="url(#gold18k)" filter="url(#dropShadow)" />
        <circle cx="0" cy="0" r="32" fill="url(#gold24k)" filter="url(#dropShadow)" />
        <circle cx="0" cy="0" r="25" fill="#2E0E0A" />
        <text x="0" y="8" font-family="'Times New Roman', serif" font-size="24" font-weight="bold" fill="#F2D06B" text-anchor="middle">PTS</text>
      </g>
    `;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200" width="1200" height="1200">
      <defs>
        <!-- Background Gradient: Clean luxury ivory linen with warm vignette -->
        <radialGradient id="bgLinen" cx="50%" cy="45%" r="68%">
          <stop offset="0%" stop-color="#FCFAF5" />
          <stop offset="55%" stop-color="#F5EFE4" />
          <stop offset="85%" stop-color="#ECE3D3" />
          <stop offset="100%" stop-color="#DFD4C0" />
        </radialGradient>

        <!-- Metallic Gradients -->
        ${Object.values(metalGradients).map(m => `
          <linearGradient id="${m.id}" x1="0%" y1="0%" x2="100%" y2="100%">
            ${m.stops}
          </linearGradient>
        `).join('')}

        <!-- Gemstone Gradients -->
        ${Object.values(stoneGradients).map(s => `
          <linearGradient id="${s.id}" x1="0%" y1="0%" x2="100%" y2="100%">
            ${s.stops}
          </linearGradient>
        `).join('')}

        <!-- Realistic Studio Shadows -->
        <filter id="shadowBlur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="36" />
        </filter>
        <filter id="contactBlur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#1F130B" flood-opacity="0.3" />
        </filter>
      </defs>

      <!-- Linen Studio Backdrop -->
      <rect width="1200" height="1200" fill="url(#bgLinen)" />

      <!-- Very subtle natural woven linen grid -->
      <g stroke="#DED3BE" stroke-opacity="0.22" stroke-width="1">
        <line x1="0" y1="150" x2="1200" y2="150" />
        <line x1="0" y1="350" x2="1200" y2="350" />
        <line x1="0" y1="600" x2="1200" y2="600" />
        <line x1="0" y1="850" x2="1200" y2="850" />
        <line x1="0" y1="1050" x2="1200" y2="1050" />
        <line x1="200" y1="0" x2="200" y2="1200" />
        <line x1="500" y1="0" x2="500" y2="1200" />
        <line x1="800" y1="0" x2="800" y2="1200" />
        <line x1="1000" y1="0" x2="1000" y2="1200" />
      </g>

      <!-- 3D Rendered Jewelry Artwork -->
      ${jewelryVisual}
    </svg>
  `;
}

module.exports = { createJewelrySvg };
