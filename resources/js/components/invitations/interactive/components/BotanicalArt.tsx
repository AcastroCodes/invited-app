import type { BotanicalOrnamentId } from '../types/invitation';

interface BotanicalArtProps {
  id: BotanicalOrnamentId;
  color: string;
  strokeWidth?: number;
  className?: string;
}

export const BOTANICAL_ORNAMENT_LABELS: Record<BotanicalOrnamentId, string> = {
  ranunculus: 'Ranúnculo grabado',
  'magnolia-branch': 'Rama de magnolia',
  'berry-sprig': 'Rama de bayas y flor',
  'wildflower-cluster': 'Ramillete silvestre',
  'hanging-rose': 'Rosa colgante',
  'dandelion-seed': 'Semilla diente de león',
  'corner-botanical': 'Esquinero botánico',
  'divider-ornament': 'Separador fino',
};

/**
 * Fine-line etched botanical gold SVG artwork inspired by the reference video's
 * ranunculus, magnolia, blossom branches, hanging rose, and drifting seeds.
 */
export function BotanicalArt({
  id,
  color,
  strokeWidth = 0.9,
  className = 'w-full h-full',
}: BotanicalArtProps) {
  const sw = strokeWidth;

  switch (id) {
    case 'ranunculus':
      return (
        <svg viewBox="0 0 220 220" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            {/* Outer delicate petals */}
            <path d="M110 18 C132 18, 154 28, 166 44 C178 36, 194 46, 192 66 C206 78, 204 102, 190 116 C200 134, 190 158, 170 166 C168 186, 148 198, 128 192 C116 206, 94 206, 82 192 C60 198, 42 182, 44 162 C26 154, 18 132, 30 114 C16 98, 20 74, 38 64 C38 44, 56 32, 74 42 C82 26, 96 18, 110 18 Z" opacity="0.88" />
            {/* Mid petal rings */}
            <path d="M110 38 C130 34, 150 48, 154 66 C172 68, 182 88, 172 106 C182 124, 170 146, 150 150 C146 168, 124 178, 108 168 C90 180, 68 170, 64 150 C44 146, 36 124, 48 106 C38 88, 48 68, 66 64 C70 46, 90 36, 110 38 Z" opacity="0.82" />
            <path d="M110 54 C126 52, 142 64, 144 80 C158 84, 164 102, 154 116 C160 132, 148 148, 132 146 C126 160, 106 164, 96 152 C80 158, 64 146, 66 130 C52 122, 54 102, 66 92 C64 76, 78 60, 94 64 C98 56, 104 54, 110 54 Z" opacity="0.78" />
            {/* Inner spiral rosette */}
            <path d="M110 70 C124 70, 136 82, 134 96 C144 102, 142 120, 130 128 C124 138, 108 140, 98 132 C84 134, 74 120, 80 106 C76 92, 86 78, 100 78 C102 72, 106 70, 110 70 Z" opacity="0.9" />
            <path d="M110 86 C122 86, 128 98, 122 108 C124 118, 112 126, 102 120 C92 120, 88 106, 96 98 C96 90, 102 86, 110 86 Z" />
            <path d="M108 98 C115 96, 120 104, 114 110 C108 114, 100 108, 104 102 C106 100, 108 100, 111 103" />
            {/* Etched shading lines */}
            <path d="M110 22 L110 38 M142 29 L136 44 M170 48 L158 58 M188 80 L174 86 M186 116 L172 114 M168 152 L156 144 M140 180 L132 164 M102 188 L104 170 M64 174 L72 158 M38 144 L52 136 M28 106 L44 106 M44 66 L58 74 M74 42 L82 54" opacity="0.48" />
            {/* Fine side bud & stem */}
            <path d="M148 182 C164 196, 182 204, 204 212" opacity="0.7" />
            <path d="M44 162 C26 178, 18 194, 10 212" opacity="0.6" />
          </g>
        </svg>
      );

    case 'magnolia-branch':
      return (
        <svg viewBox="0 0 320 210" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            {/* Main sweeping branch */}
            <path d="M10 198 C65 170, 128 134, 198 110 C244 94, 280 72, 308 38" />
            <path d="M118 146 C148 156, 188 154, 224 140" opacity="0.75" />
            {/* Central magnolia blossom */}
            <path d="M148 112 C122 86, 108 48, 134 26 C158 40, 166 78, 148 112 Z" />
            <path d="M150 112 C154 74, 174 34, 208 28 C210 62, 186 98, 150 112 Z" />
            <path d="M146 114 C112 104, 72 88, 66 56 C98 56, 132 82, 146 114 Z" opacity="0.88" />
            <path d="M152 114 C180 100, 214 90, 232 106 C206 126, 176 128, 152 114 Z" opacity="0.82" />
            {/* Petal veining */}
            <path d="M148 106 C142 82, 138 58, 134 32 M148 108 C166 84, 184 58, 202 36 M142 108 C118 92, 92 78, 72 62" opacity="0.4" />
            {/* Side unopened magnolia bud */}
            <path d="M242 92 C252 68, 272 52, 288 46 C284 68, 270 88, 242 92 Z" />
            <path d="M250 86 C264 70, 274 60, 284 52" opacity="0.45" />
            {/* Delicate leaves */}
            <path d="M76 164 C56 144, 42 126, 34 104 C60 112, 78 134, 76 164 Z" opacity="0.78" />
            <path d="M72 158 C60 140, 48 124, 38 108" opacity="0.45" />
            <path d="M98 158 C108 182, 130 194, 156 196 C140 172, 120 158, 98 158 Z" opacity="0.76" />
            {/* Secondary rose accent lower left */}
            <path d="M70 184 C58 172, 36 174, 28 190 C42 204, 66 202, 70 184 Z" opacity="0.7" />
            <circle cx="50" cy="187" r="7" opacity="0.55" />
            {/* Tiny buds along twig */}
            <circle cx="222" cy="140" r="4" opacity="0.75" />
            <circle cx="236" cy="134" r="3" opacity="0.65" />
            <circle cx="292" cy="48" r="2.8" opacity="0.7" />
          </g>
        </svg>
      );

    case 'berry-sprig':
      return (
        <svg viewBox="0 0 180 280" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            {/* Tall graceful stem */}
            <path d="M68 270 C74 218, 94 166, 108 112 C118 76, 134 42, 146 14" />
            <path d="M94 162 C116 146, 138 126, 154 102" opacity="0.8" />
            <path d="M106 116 C82 98, 62 76, 48 48" opacity="0.8" />
            <path d="M122 68 C142 62, 156 50, 166 36" opacity="0.72" />
            {/* Delicate flower on stem */}
            <path d="M96 148 C118 128, 150 132, 156 158 C162 182, 138 206, 114 200 C92 194, 78 168, 96 148 Z" opacity="0.82" />
            <path d="M108 160 C120 150, 138 154, 140 170 C142 182, 128 192, 116 186 C104 182, 100 168, 108 160 Z" opacity="0.72" />
            <circle cx="123" cy="170" r="6" opacity="0.85" />
            <path d="M123 164 L123 142 M128 166 L146 154 M128 175 L144 186 M118 175 L104 188 M116 166 L100 154" opacity="0.45" />
            {/* Berry clusters */}
            <circle cx="146" cy="14" r="4.5" />
            <circle cx="136" cy="24" r="4" />
            <circle cx="156" cy="28" r="3.5" />
            <circle cx="164" cy="38" r="4" />
            <circle cx="134" cy="54" r="4" />
            <circle cx="150" cy="58" r="3.5" />
            <circle cx="48" cy="48" r="4.5" />
            <circle cx="58" cy="60" r="3.8" />
            <circle cx="42" cy="66" r="3.5" />
            <circle cx="72" cy="78" r="4.2" />
            <circle cx="62" cy="90" r="3.6" />
            <circle cx="154" cy="102" r="4.5" />
            <circle cx="144" cy="116" r="3.8" />
            <circle cx="162" cy="118" r="3.4" />
            {/* Small delicate leaves */}
            <path d="M84 212 C62 204, 46 190, 42 174 C60 180, 76 194, 84 212 Z" opacity="0.74" />
            <path d="M78 236 C96 226, 114 222, 130 228 C114 240, 96 244, 78 236 Z" opacity="0.68" />
          </g>
        </svg>
      );

    case 'wildflower-cluster':
      return (
        <svg viewBox="0 0 260 220" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            {/* Stems */}
            <path d="M22 214 C56 172, 92 128, 128 72" />
            <path d="M36 214 C90 186, 148 164, 214 148" />
            <path d="M12 206 C38 148, 52 94, 62 34" opacity="0.82" />
            {/* Starburst wildflower 1 */}
            <g transform="translate(128, 66)">
              <circle cx="0" cy="0" r="7" />
              {Array.from({ length: 14 }).map((_, i) => {
                const a = (i * Math.PI * 2) / 14;
                const r2 = i % 2 === 0 ? 34 : 25;
                return (
                  <path
                    key={i}
                    d={`M${Math.cos(a) * 8} ${Math.sin(a) * 8} Q${Math.cos(a + 0.14) * (r2 * 0.65)} ${Math.sin(a + 0.14) * (r2 * 0.65)} ${Math.cos(a) * r2} ${Math.sin(a) * r2}`}
                    opacity="0.82"
                  />
                );
              })}
            </g>
            {/* Starburst wildflower 2 */}
            <g transform="translate(206, 146)">
              <circle cx="0" cy="0" r="5.5" />
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * Math.PI * 2) / 12;
                const r2 = i % 2 === 0 ? 28 : 20;
                return (
                  <line
                    key={i}
                    x1={Math.cos(a) * 6}
                    y1={Math.sin(a) * 6}
                    x2={Math.cos(a) * r2}
                    y2={Math.sin(a) * r2}
                    opacity="0.78"
                  />
                );
              })}
            </g>
            {/* Tall thistle / blossom sprig */}
            <g transform="translate(62, 34)">
              <ellipse cx="0" cy="0" rx="10" ry="14" opacity="0.84" />
              <path d="M-12 -10 L-20 -24 M-4 -14 L-6 -28 M4 -14 L6 -28 M12 -10 L20 -24" opacity="0.7" />
            </g>
            {/* Fine fern fronds */}
            <path d="M84 148 C62 132, 48 118, 38 102 C62 110, 80 124, 84 148 Z" opacity="0.72" />
            <path d="M108 184 C128 198, 152 204, 174 202 C154 186, 130 176, 108 184 Z" opacity="0.68" />
          </g>
        </svg>
      );

    case 'hanging-rose':
      return (
        <svg viewBox="0 0 280 180" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            {/* Upper curved stem */}
            <path d="M268 18 C210 38, 156 54, 96 66 C74 70, 52 78, 38 92" />
            {/* Etched leaves */}
            <path d="M168 48 C184 72, 186 104, 166 128 C148 104, 146 72, 168 48 Z" opacity="0.86" />
            <path d="M166 56 L166 120 M166 74 L154 88 M166 78 L178 90 M166 96 L156 108 M166 100 L176 112" opacity="0.45" />
            <path d="M210 34 C224 54, 244 70, 266 76 C250 50, 232 36, 210 34 Z" opacity="0.76" />
            <path d="M196 42 C180 26, 162 16, 144 14 C162 30, 178 40, 196 42 Z" opacity="0.72" />
            {/* Hanging rose bud facing down-left */}
            <path d="M98 66 C82 96, 52 128, 18 136 C28 104, 54 78, 98 66 Z" opacity="0.92" />
            <path d="M96 68 C94 102, 74 136, 44 156 C44 124, 64 90, 96 68 Z" opacity="0.88" />
            <path d="M94 68 C108 92, 108 122, 86 144 C78 118, 80 90, 94 68 Z" opacity="0.82" />
            <path d="M36 124 C50 110, 68 94, 86 78 M56 142 C68 122, 78 104, 88 82" opacity="0.45" />
          </g>
        </svg>
      );

    case 'dandelion-seed':
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 68 C26 54, 34 42, 42 32" />
            <ellipse cx="17" cy="70" rx="2.6" ry="5" transform="rotate(32 17 70)" fill={color} fillOpacity="0.45" />
            <path d="M42 32 L24 14 M42 32 L32 10 M42 32 L44 8 M42 32 L56 12 M42 32 L66 22 M42 32 L68 34 M42 32 L60 46" opacity="0.88" />
            <path d="M42 32 L20 26 M42 32 L50 18 M42 32 L62 16" opacity="0.6" />
            <circle cx="24" cy="14" r="1" fill={color} />
            <circle cx="44" cy="8" r="1" fill={color} />
            <circle cx="66" cy="22" r="1" fill={color} />
          </g>
        </svg>
      );

    case 'corner-botanical':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 98 C38 78, 52 60, 74 44 C86 36, 98 26, 108 14" />
            <path d="M44 74 C38 56, 46 34, 68 28 C78 44, 70 68, 44 74 Z" opacity="0.85" />
            <path d="M58 64 C76 58, 96 66, 98 86 C78 92, 60 82, 58 64 Z" opacity="0.82" />
            <path d="M48 64 C54 48, 60 40, 64 34 M66 72 C76 74, 86 78, 92 82" opacity="0.45" />
            <circle cx="38" cy="84" r="11" opacity="0.72" />
            <circle cx="38" cy="84" r="5" opacity="0.6" />
            <circle cx="104" cy="20" r="3" opacity="0.75" />
            <circle cx="94" cy="26" r="2.4" opacity="0.65" />
          </g>
        </svg>
      );

    case 'divider-ornament':
      return (
        <svg viewBox="0 0 220 28" fill="none" className={className} aria-hidden="true">
          <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
            <line x1="8" y1="14" x2="88" y2="14" opacity="0.65" />
            <line x1="132" y1="14" x2="212" y2="14" opacity="0.65" />
            <path d="M92 14 C100 6, 104 6, 110 14 C116 6, 120 6, 128 14 C120 22, 116 22, 110 14 C104 22, 100 22, 92 14 Z" />
            <circle cx="110" cy="14" r="2.2" fill={color} />
          </g>
        </svg>
      );
  }
}
