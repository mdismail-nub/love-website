export type FrameMode = 'solo' | 'couple';

export type FrameId =
  | 'solo-gingham'
  | 'solo-botanical'
  | 'solo-pink-camera'
  | 'solo-polaroid'
  | 'solo-editorial'
  | 'solo-slim-strip'
  | 'couple-love-letter'
  | 'couple-velvet-film'
  | 'couple-hearts-collage'
  | 'couple-diptych'
  | 'couple-postcard'
  | 'couple-duo-strip';

export interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  presentation?: 'plain' | 'polaroid' | 'film' | 'rounded';
  tone?: 'color' | 'mono';
  cropBehavior?: 'cover' | 'contain';
  side?: 'owner' | 'partner';
}

export interface FrameTextField {
  id: string;
  label: string;
  placeholder: string;
  defaultValue: string;
}

export interface FrameSpec {
  id: FrameId;
  mode: FrameMode;
  name: string;
  tagline: string;
  width: number;
  height: number;
  decoration: FrameId;
  backgroundImage?: string;
  cropBehavior: 'cover' | 'contain';
  bg: string;
  fg: string;
  accent: string;
  borderColor: string;
  slots: FrameSlot[];
  textFields: FrameTextField[];
}

export const DEFAULT_SOLO_FRAME_ID: FrameId = 'solo-gingham';
export const DEFAULT_COUPLE_FRAME_ID: FrameId = 'couple-love-letter';

export const FRAMES: FrameSpec[] = [
  // ======================== SOLO FRAMES ========================
  {
    id: 'solo-gingham',
    mode: 'solo',
    name: 'Blue Gingham',
    tagline: '9:16 pastel plaid & tulips',
    width: 900,
    height: 1600,
    decoration: 'solo-gingham',
    backgroundImage: '/assets/aistudio/download__6__acc42da6.jpg',
    cropBehavior: 'cover',
    bg: '#EEF4FA',
    fg: '#2B4865',
    accent: '#6E9EC1',
    borderColor: 'rgba(43, 72, 101, 0.22)',
    slots: [
      { x: 0.048, y: 0.140, width: 0.430, height: 0.316, rotation: -0.8, presentation: 'plain' },
      { x: 0.548, y: 0.198, width: 0.382, height: 0.282, rotation: 0.5, presentation: 'plain' },
      { x: 0.040, y: 0.486, width: 0.396, height: 0.295, rotation: 0.5, presentation: 'plain' },
      { x: 0.493, y: 0.540, width: 0.420, height: 0.296, rotation: 0.5, presentation: 'plain' },
    ],
    textFields: [
      { id: 'caption', label: 'Your text', placeholder: 'Write a caption or date…', defaultValue: '' },
    ],
  },
  {
    id: 'solo-botanical',
    mode: 'solo',
    name: 'Vintage Botanical',
    tagline: '9:16 floral & center instant',
    width: 900,
    height: 1600,
    decoration: 'solo-botanical',
    backgroundImage: '/assets/aistudio/download__3__f528a2b2.jpg',
    cropBehavior: 'cover',
    bg: '#EBE2D0',
    fg: '#3E3328',
    accent: '#8D735B',
    borderColor: 'rgba(62, 51, 40, 0.25)',
    slots: [
      { x: 0.030, y: 0.155, width: 0.440, height: 0.248, presentation: 'plain' },
      { x: 0.515, y: 0.055, width: 0.455, height: 0.315, presentation: 'plain' },
      { x: 0.440, y: 0.422, width: 0.258, height: 0.242, presentation: 'plain' },
      { x: 0.030, y: 0.445, width: 0.365, height: 0.310, presentation: 'plain' },
      { x: 0.575, y: 0.688, width: 0.395, height: 0.280, presentation: 'plain' },
    ],
    textFields: [
      { id: 'caption', label: 'Your text', placeholder: 'Add a short note…', defaultValue: '' },
    ],
  },
  {
    id: 'solo-pink-camera',
    mode: 'solo',
    name: 'Pink Camera & Film',
    tagline: '9:16 camera screen & film strip',
    width: 900,
    height: 1600,
    decoration: 'solo-pink-camera',
    backgroundImage: '/assets/aistudio/download__5__9b2ad20b.jpg',
    cropBehavior: 'cover',
    bg: '#F8DFE6',
    fg: '#5C3542',
    accent: '#C46E89',
    borderColor: 'rgba(92, 53, 66, 0.24)',
    slots: [
      { x: 0.082, y: 0.314, width: 0.352, height: 0.160, rotation: 3.6, presentation: 'plain' },
      { x: 0.624, y: 0.430, width: 0.274, height: 0.112, rotation: 4.5, presentation: 'plain' },
      { x: 0.605, y: 0.562, width: 0.274, height: 0.112, rotation: 4.5, presentation: 'plain' },
      { x: 0.586, y: 0.692, width: 0.274, height: 0.112, rotation: 4.5, presentation: 'plain' },
      { x: 0.567, y: 0.824, width: 0.274, height: 0.112, rotation: 4.5, presentation: 'plain' },
    ],
    textFields: [
      { id: 'caption', label: 'Your text', placeholder: 'Add your custom note…', defaultValue: '' },
    ],
  },
  {
    id: 'solo-polaroid',
    mode: 'solo',
    name: 'Instant Portrait',
    tagline: '4:5 solo signature card',
    width: 1080,
    height: 1350,
    decoration: 'solo-polaroid',
    cropBehavior: 'cover',
    bg: '#FCF9F2',
    fg: '#2B2623',
    accent: '#A76D59',
    borderColor: 'rgba(43, 38, 35, 0.18)',
    slots: [
      { x: 0.085, y: 0.075, width: 0.830, height: 0.700, presentation: 'plain' },
    ],
    textFields: [
      { id: 'title', label: 'Title', placeholder: 'Write a title…', defaultValue: '' },
      { id: 'date', label: 'Date or place', placeholder: 'Optional date or place…', defaultValue: '' },
    ],
  },
  {
    id: 'solo-editorial',
    mode: 'solo',
    name: 'Gallery Mat',
    tagline: '3:4 museum portrait frame',
    width: 1080,
    height: 1440,
    decoration: 'solo-editorial',
    cropBehavior: 'cover',
    bg: '#F2ECE2',
    fg: '#23201D',
    accent: '#5E534A',
    borderColor: 'rgba(35, 32, 29, 0.22)',
    slots: [
      { x: 0.125, y: 0.105, width: 0.750, height: 0.670, presentation: 'plain' },
    ],
    textFields: [
      { id: 'title', label: 'Title', placeholder: 'Add your title…', defaultValue: '' },
      { id: 'subtitle', label: 'Subtitle', placeholder: 'Add a subtitle or date…', defaultValue: '' },
    ],
  },
  {
    id: 'solo-slim-strip',
    mode: 'solo',
    name: 'Slim Booth Strip',
    tagline: '2:5 tall single-person strip',
    width: 640,
    height: 1600,
    decoration: 'solo-slim-strip',
    cropBehavior: 'cover',
    bg: '#F6F4EF',
    fg: '#2A2521',
    accent: '#7D6A5C',
    borderColor: 'rgba(42, 37, 33, 0.24)',
    slots: [
      { x: 0.110, y: 0.055, width: 0.780, height: 0.255, presentation: 'plain' },
      { x: 0.110, y: 0.340, width: 0.780, height: 0.255, presentation: 'plain' },
      { x: 0.110, y: 0.625, width: 0.780, height: 0.255, presentation: 'plain' },
    ],
    textFields: [
      { id: 'caption', label: 'Your text', placeholder: 'Add custom footer text…', defaultValue: '' },
    ],
  },

  // ======================== COUPLE FRAMES ========================
  {
    id: 'couple-love-letter',
    mode: 'couple',
    name: 'Love Letter & Kisses',
    tagline: '9:16 wax seal & plushie collage',
    width: 900,
    height: 1600,
    decoration: 'couple-love-letter',
    backgroundImage: '/assets/aistudio/Love__d29f3cc4.jpg',
    cropBehavior: 'cover',
    bg: '#F4EBD9',
    fg: '#6E2626',
    accent: '#9E2B2B',
    borderColor: 'rgba(110, 38, 38, 0.24)',
    slots: [
      { x: 0.482, y: 0.190, width: 0.452, height: 0.258, presentation: 'plain', side: 'owner' },
      { x: 0.478, y: 0.486, width: 0.432, height: 0.236, presentation: 'plain', side: 'partner' },
      { x: 0.080, y: 0.440, width: 0.288, height: 0.118, presentation: 'plain', side: 'owner' },
      { x: 0.080, y: 0.568, width: 0.288, height: 0.118, presentation: 'plain', side: 'partner' },
      { x: 0.080, y: 0.696, width: 0.288, height: 0.118, presentation: 'plain', side: 'owner' },
    ],
    textFields: [
      { id: 'title', label: 'Your text', placeholder: 'Names or short note…', defaultValue: '' },
      { id: 'date', label: 'Date', placeholder: 'Optional date…', defaultValue: '' },
    ],
  },
  {
    id: 'couple-velvet-film',
    mode: 'couple',
    name: 'Velvet Film & Cherries',
    tagline: '9:16 burgundy velvet & bow',
    width: 900,
    height: 1600,
    decoration: 'couple-velvet-film',
    backgroundImage: '/assets/aistudio/download__4__003ce2f3.jpg',
    cropBehavior: 'cover',
    bg: '#4A1219',
    fg: '#5C1B22',
    accent: '#8D232E',
    borderColor: 'rgba(74, 18, 25, 0.35)',
    slots: [
      { x: 0.082, y: 0.176, width: 0.394, height: 0.168, rotation: -3.5, presentation: 'plain', side: 'owner' },
      { x: 0.105, y: 0.369, width: 0.394, height: 0.168, rotation: -3.5, presentation: 'plain', side: 'owner' },
      { x: 0.128, y: 0.562, width: 0.394, height: 0.168, rotation: -3.5, presentation: 'plain', side: 'partner' },
      { x: 0.151, y: 0.755, width: 0.394, height: 0.168, rotation: -3.5, presentation: 'plain', side: 'partner' },
    ],
    textFields: [
      { id: 'note', label: 'Your note', placeholder: 'Write a personal note…', defaultValue: '' },
    ],
  },
  {
    id: 'couple-hearts-collage',
    mode: 'couple',
    name: 'Hearts & Sheet Music',
    tagline: '9:16 scattered hearts & floral',
    width: 900,
    height: 1600,
    decoration: 'couple-hearts-collage',
    backgroundImage: '/assets/aistudio/download__2__ae03cbee.jpg',
    cropBehavior: 'cover',
    bg: '#F4EFE4',
    fg: '#5B2C2E',
    accent: '#B64648',
    borderColor: 'rgba(91, 44, 46, 0.24)',
    slots: [
      { x: 0.452, y: 0.018, width: 0.520, height: 0.200, rotation: 3.5, presentation: 'plain', side: 'owner' },
      { x: 0.024, y: 0.115, width: 0.495, height: 0.315, presentation: 'plain', side: 'partner' },
      { x: 0.592, y: 0.260, width: 0.390, height: 0.376, presentation: 'plain', side: 'owner' },
      { x: 0.018, y: 0.438, width: 0.555, height: 0.324, presentation: 'plain', side: 'partner' },
      { x: 0.022, y: 0.772, width: 0.810, height: 0.220, presentation: 'plain', side: 'owner' },
    ],
    textFields: [
      { id: 'caption', label: 'Your text', placeholder: 'Add names or a message…', defaultValue: '' },
    ],
  },
  {
    id: 'couple-diptych',
    mode: 'couple',
    name: 'Side-by-Side Diptych',
    tagline: '4:3 wide couple gallery frame',
    width: 1400,
    height: 1050,
    decoration: 'couple-diptych',
    cropBehavior: 'cover',
    bg: '#F5F1E8',
    fg: '#26221F',
    accent: '#8E4942',
    borderColor: 'rgba(38, 34, 31, 0.2)',
    slots: [
      { x: 0.060, y: 0.110, width: 0.415, height: 0.680, presentation: 'plain', side: 'owner' },
      { x: 0.525, y: 0.110, width: 0.415, height: 0.680, presentation: 'plain', side: 'partner' },
    ],
    textFields: [
      { id: 'title', label: 'Title', placeholder: 'Names or title…', defaultValue: '' },
      { id: 'date', label: 'Date', placeholder: 'Optional date…', defaultValue: '' },
    ],
  },
  {
    id: 'couple-postcard',
    mode: 'couple',
    name: 'Airmail Postcard',
    tagline: '5:4 wide keepsake postcard',
    width: 1350,
    height: 1080,
    decoration: 'couple-postcard',
    cropBehavior: 'cover',
    bg: '#F8F4EC',
    fg: '#33485E',
    accent: '#B84A39',
    borderColor: 'rgba(51, 72, 94, 0.28)',
    slots: [
      { x: 0.075, y: 0.150, width: 0.400, height: 0.610, rotation: -2.5, presentation: 'polaroid', side: 'owner' },
      { x: 0.525, y: 0.180, width: 0.400, height: 0.610, rotation: 2.5, presentation: 'polaroid', side: 'partner' },
    ],
    textFields: [
      { id: 'message', label: 'Postcard note', placeholder: 'Write your message…', defaultValue: '' },
      { id: 'date', label: 'Date', placeholder: 'Optional date…', defaultValue: '' },
    ],
  },
  {
    id: 'couple-duo-strip',
    mode: 'couple',
    name: 'Torn Duo Card',
    tagline: '5:7 stacked couple card',
    width: 1000,
    height: 1400,
    decoration: 'couple-duo-strip',
    cropBehavior: 'cover',
    bg: '#F6F4EF',
    fg: '#2B2623',
    accent: '#7D6A5C',
    borderColor: 'rgba(43, 38, 35, 0.24)',
    slots: [
      { x: 0.105, y: 0.095, width: 0.790, height: 0.365, presentation: 'plain', side: 'owner' },
      { x: 0.105, y: 0.495, width: 0.790, height: 0.365, presentation: 'plain', side: 'partner' },
    ],
    textFields: [
      { id: 'title', label: 'Title', placeholder: 'Add names or a note…', defaultValue: '' },
      { id: 'date', label: 'Date', placeholder: 'Optional date…', defaultValue: '' },
    ],
  },
];

export const SOLO_FRAMES: FrameSpec[] = FRAMES.filter((frame) => frame.mode === 'solo');
export const COUPLE_FRAMES: FrameSpec[] = FRAMES.filter((frame) => frame.mode === 'couple');

export const FRAME_MAP: Record<FrameId, FrameSpec> = FRAMES.reduce(
  (acc, frame) => {
    acc[frame.id] = frame;
    return acc;
  },
  {} as Record<FrameId, FrameSpec>,
);

const LEGACY_FRAME_ALIASES: Record<string, FrameId> = {
  'torn-paper': 'couple-duo-strip',
  'classic-instant': 'couple-postcard',
  'vintage-film': 'solo-pink-camera',
  'scrapbook': 'couple-velvet-film',
  'clean-modern': 'couple-diptych',
  'double-grid': 'solo-gingham',
  'cinema-letterbox': 'couple-love-letter',
  'notebook-grid': 'solo-editorial',
  'postage-stamp': 'couple-postcard',
  'duo-archive': 'couple-hearts-collage',
};

export function getFramesByMode(mode: FrameMode): FrameSpec[] {
  return mode === 'solo' ? SOLO_FRAMES : COUPLE_FRAMES;
}

export function getFrameSpec(id?: string | null, fallbackMode: FrameMode = 'solo'): FrameSpec {
  if (id && id in FRAME_MAP) {
    return FRAME_MAP[id as FrameId];
  }
  if (id && id in LEGACY_FRAME_ALIASES) {
    return FRAME_MAP[LEGACY_FRAME_ALIASES[id]];
  }
  return fallbackMode === 'couple' ? FRAME_MAP[DEFAULT_COUPLE_FRAME_ID] : FRAME_MAP[DEFAULT_SOLO_FRAME_ID];
}

export function getFrameTextDefaults(frame: FrameSpec): Record<string, string> {
  return Object.fromEntries(frame.textFields.map((field) => [field.id, field.defaultValue]));
}

export function sanitizeFrameTextValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, 60);
}

export function getFrameBackgroundSvg(frame: FrameSpec): string {
  const w = frame.width;
  const h = frame.height;
  let pattern = '';

  switch (frame.decoration) {
    case 'solo-polaroid':
      pattern = `<pattern id="paper" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="5" cy="7" r="1" fill="#8C7E70" opacity=".09"/><circle cx="20" cy="24" r="1" fill="#fff" opacity=".5"/></pattern>`;
      break;
    case 'solo-editorial':
      pattern = `<pattern id="paper" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M0 18h36" stroke="#8C7E70" stroke-width="1" opacity=".07"/></pattern>`;
      break;
    case 'solo-slim-strip':
      pattern = `<pattern id="paper" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r="1" fill="#61584D" opacity=".1"/><circle cx="19" cy="22" r="1" fill="#fff" opacity=".45"/></pattern>`;
      break;
    case 'couple-diptych':
      pattern = `<pattern id="paper" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1" fill="#7C6D60" opacity=".09"/></pattern>`;
      break;
    case 'couple-postcard':
      pattern = `<pattern id="paper" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 12h48M0 36h48" stroke="#7186A0" stroke-width="1" opacity=".12"/></pattern>`;
      break;
    case 'couple-duo-strip':
      pattern = `<pattern id="paper" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r="1" fill="#61584D" opacity=".1"/><circle cx="19" cy="22" r="1" fill="#fff" opacity=".45"/></pattern>`;
      break;
    default:
      pattern = `<pattern id="paper" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#000" opacity=".04"/></pattern>`;
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${pattern}</defs><rect width="${w}" height="${h}" fill="${frame.bg}"/><rect width="${w}" height="${h}" fill="url(#paper)"/></svg>`;
}

export function getFrameBackgroundDataUrl(frame: FrameSpec): string {
  if (frame.backgroundImage) {
    return frame.backgroundImage;
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFrameBackgroundSvg(frame))}`;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (char) => {
    const entities: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      "'": '&apos;',
      '"': '&quot;',
    };
    return entities[char];
  });
}

export function getFrameOverlaySvg(
  frame: FrameSpec,
  textValues: Record<string, string> = {},
): string {
  const w = frame.width;
  const h = frame.height;
  const field = (id: string) => {
    const raw = textValues[id] ?? '';
    return escapeXml(sanitizeFrameTextValue(raw));
  };

  let artwork = '';

  switch (frame.decoration) {
    case 'solo-gingham': {
      const caption = field('caption');
      if (caption) {
        artwork = `
          <rect x="${w * 0.25}" y="${h * 0.946}" width="${w * 0.50}" height="${h * 0.04}" rx="12" fill="#F4F8FC" opacity="0.96"/>
          <text x="${w / 2}" y="${h * 0.972}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="28" font-style="italic">${caption}</text>
        `;
      }
      break;
    }
    case 'solo-botanical': {
      const caption = field('caption');
      if (caption) {
        artwork = `
          <rect x="${w * 0.20}" y="${h * 0.935}" width="${w * 0.60}" height="${h * 0.044}" rx="10" fill="#F7F1E5" opacity="0.92"/>
          <text x="${w / 2}" y="${h * 0.964}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="27" font-style="italic">${caption}</text>
        `;
      }
      break;
    }
    case 'solo-pink-camera': {
      const caption = field('caption');
      if (caption) {
        artwork = `
          <rect x="${w * 0.08}" y="${h * 0.92}" width="${w * 0.44}" height="${h * 0.046}" rx="12" fill="#FFF7F9" opacity="0.94"/>
          <text x="${w * 0.30}" y="${h * 0.950}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="25" font-style="italic">${caption}</text>
        `;
      }
      break;
    }
    case 'solo-polaroid': {
      const title = field('title');
      const date = field('date');
      artwork = `<rect x="34" y="34" width="${w - 68}" height="${h - 68}" fill="none" stroke="${frame.borderColor}" stroke-width="2"/>`;
      if (title) {
        artwork += `<text x="${w / 2}" y="${h * 0.855}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="44" font-style="italic">${title}</text>`;
      }
      if (date) {
        artwork += `<text x="${w / 2}" y="${h * 0.915}" text-anchor="middle" fill="${frame.accent}" font-family="Arial, sans-serif" font-size="24" font-weight="600" letter-spacing="4">${date}</text>`;
      }
      break;
    }
    case 'solo-editorial': {
      const title = field('title');
      const subtitle = field('subtitle');
      artwork = `<rect x="46" y="46" width="${w - 92}" height="${h - 92}" fill="none" stroke="${frame.borderColor}" stroke-width="2"/>
        <rect x="${w * 0.12}" y="${h * 0.10}" width="${w * 0.76}" height="${h * 0.68}" fill="none" stroke="${frame.accent}" stroke-width="1.5" opacity="0.5"/>`;
      if (title) {
        artwork += `<text x="${w / 2}" y="${h * 0.855}" text-anchor="middle" fill="${frame.fg}" font-family="Arial, sans-serif" font-size="36" font-weight="700" letter-spacing="5">${title}</text>`;
      }
      if (subtitle) {
        artwork += `<text x="${w / 2}" y="${h * 0.905}" text-anchor="middle" fill="${frame.accent}" font-family="Georgia, serif" font-size="26" font-style="italic">${subtitle}</text>`;
      }
      break;
    }
    case 'solo-slim-strip': {
      const caption = field('caption');
      artwork = `<path d="M16 24l36-8 40 10 38-9 42 10 44-11 42 10 44-9 42 11 40-10 44 10 42-9 44 11 42-10 40 8" fill="none" stroke="#C9C1B5" stroke-width="6" opacity=".75"/>`;
      if (caption) {
        artwork += `<text x="${w / 2}" y="${h * 0.94}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="28" font-style="italic">${caption}</text>`;
      }
      break;
    }
    case 'couple-love-letter': {
      const title = field('title');
      const date = field('date');
      const combined = [title, date].filter(Boolean).join(' · ');
      if (combined) {
        artwork = `
          <rect x="${w * 0.08}" y="${h * 0.935}" width="${w * 0.44}" height="${h * 0.044}" rx="10" fill="#FBF5EA" opacity="0.94"/>
          <text x="${w * 0.30}" y="${h * 0.964}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="25" font-style="italic">${combined}</text>
        `;
      }
      break;
    }
    case 'couple-velvet-film': {
      const note = field('note');
      if (note) {
        artwork = `
          <rect x="${w * 0.56}" y="${h * 0.875}" width="${w * 0.38}" height="${h * 0.046}" rx="10" fill="#FBF5EA" opacity="0.93"/>
          <text x="${w * 0.75}" y="${h * 0.905}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="24" font-style="italic">${note}</text>
        `;
      }
      break;
    }
    case 'couple-hearts-collage': {
      const caption = field('caption');
      if (caption) {
        artwork = `
          <rect x="${w * 0.14}" y="${h * 0.935}" width="${w * 0.62}" height="${h * 0.044}" rx="10" fill="#FCF9F2" opacity="0.92"/>
          <text x="${w * 0.45}" y="${h * 0.964}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="26" font-style="italic">${caption}</text>
        `;
      }
      break;
    }
    case 'couple-diptych': {
      const title = field('title');
      const date = field('date');
      artwork = `<rect x="34" y="34" width="${w - 68}" height="${h - 68}" fill="none" stroke="${frame.borderColor}" stroke-width="2"/>`;
      if (title) {
        artwork += `<text x="${w / 2}" y="${h * 0.875}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="40" font-style="italic">${title}</text>`;
      }
      if (date) {
        artwork += `<text x="${w / 2}" y="${h * 0.935}" text-anchor="middle" fill="${frame.accent}" font-family="Arial, sans-serif" font-size="22" font-weight="600" letter-spacing="4">${date}</text>`;
      }
      break;
    }
    case 'couple-postcard': {
      const message = field('message');
      const date = field('date');
      artwork = `
        <rect x="32" y="32" width="${w - 64}" height="${h - 64}" rx="18" fill="none" stroke="${frame.accent}" stroke-width="6" stroke-dasharray="2 16" stroke-linecap="round"/>
        <path d="M${w - 140} 58h86v96h-86z" fill="none" stroke="${frame.accent}" stroke-width="3.5"/>
        <path d="M${w - 97} 102c6-13 20-12 22 2-1 11-11 17-22 25-11-8-21-14-22-25 2-14 16-15 22-2z" fill="${frame.accent}"/>
      `;
      if (message) {
        artwork += `<text x="${w * 0.08}" y="${h * 0.895}" fill="${frame.fg}" font-family="Georgia, serif" font-size="34" font-style="italic">${message}</text>`;
      }
      if (date) {
        artwork += `<text x="${w * 0.92}" y="${h * 0.895}" text-anchor="end" fill="${frame.accent}" font-family="Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="3">${date}</text>`;
      }
      break;
    }
    case 'couple-duo-strip': {
      const title = field('title');
      const date = field('date');
      artwork = `<path d="M20 35l38-10 42 13 40-12 44 14 48-15 47 14 45-12 48 13 45-14 46 12 45-11 48 13 48-11 45 12 46-9" fill="none" stroke="#C9C1B5" stroke-width="8" opacity=".8"/>`;
      if (title) {
        artwork += `<text x="${w / 2}" y="${h * 0.915}" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="36" font-style="italic">${title}</text>`;
      }
      if (date) {
        artwork += `<text x="${w / 2}" y="${h * 0.955}" text-anchor="middle" fill="${frame.accent}" font-family="Arial, sans-serif" font-size="21" font-weight="600" letter-spacing="4">${date}</text>`;
      }
      break;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${artwork}</svg>`;
}

export function getFrameOverlayDataUrl(frame: FrameSpec, textValues?: Record<string, string>): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFrameOverlaySvg(frame, textValues))}`;
}
