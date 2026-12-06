export type FrameId =
  | 'torn-paper'
  | 'classic-instant'
  | 'vintage-film'
  | 'scrapbook'
  | 'clean-modern'
  | 'double-grid'
  | 'cinema-letterbox'
  | 'notebook-grid'
  | 'postage-stamp'
  | 'duo-archive';

export interface FrameSlot {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  presentation?: 'plain' | 'polaroid' | 'film' | 'rounded';
  tone?: 'color' | 'mono';
  cropBehavior?: 'cover' | 'contain';
}

export interface FrameTextField {
  id: string;
  label: string;
  placeholder: string;
  defaultValue: string;
}

export interface FrameSpec {
  id: FrameId;
  name: string;
  tagline: string;
  decoration: FrameId;
  cropBehavior: 'cover' | 'contain';
  bg: string;
  fg: string;
  accent: string;
  borderColor: string;
  footerText: string;
  slots: FrameSlot[];
  coupleSlots: FrameSlot[];
  textFields: FrameTextField[];
}

const stackSlots: FrameSlot[] = [
  { x: 0.1, y: 0.105, width: 0.8, height: 0.16, presentation: 'plain' },
  { x: 0.1, y: 0.3, width: 0.8, height: 0.16, presentation: 'plain' },
  { x: 0.1, y: 0.495, width: 0.8, height: 0.16, presentation: 'plain' },
  { x: 0.1, y: 0.69, width: 0.8, height: 0.16, presentation: 'plain' },
];

export const FRAMES: FrameSpec[] = [
  {
    id: 'torn-paper',
    name: 'Torn Booth Strip',
    tagline: 'The original four-pose strip',
    decoration: 'torn-paper',
    cropBehavior: 'cover',
    bg: '#F6F4EF',
    fg: '#5A534C',
    accent: '#161412',
    borderColor: 'rgba(20, 18, 16, 0.35)',
    footerText: 'OTHER HALF  ·  4 POSES',
    slots: stackSlots,
    coupleSlots: [
      { x: 0.12, y: 0.18, width: 0.76, height: 0.27, presentation: 'plain' },
      { x: 0.12, y: 0.53, width: 0.76, height: 0.27, presentation: 'plain' },
    ],
    textFields: [],
  },
  {
    id: 'classic-instant',
    name: '11:11 Collage',
    tagline: 'Asymmetric moments & blue blooms',
    decoration: 'classic-instant',
    cropBehavior: 'cover',
    bg: '#FCFCF8',
    fg: '#273C55',
    accent: '#6E9EC1',
    borderColor: 'rgba(39, 60, 85, 0.2)',
    footerText: 'MAKE A WISH',
    slots: [
      { x: 0.07, y: 0.2, width: 0.49, height: 0.27, rotation: -2, presentation: 'plain' },
      { x: 0.59, y: 0.19, width: 0.33, height: 0.2, rotation: 2, presentation: 'plain' },
      { x: 0.58, y: 0.43, width: 0.34, height: 0.19, rotation: -1, presentation: 'plain' },
      { x: 0.1, y: 0.56, width: 0.36, height: 0.24, rotation: 1, presentation: 'plain' },
      { x: 0.52, y: 0.67, width: 0.4, height: 0.18, rotation: -2, presentation: 'plain' },
    ],
    coupleSlots: [
      { x: 0.07, y: 0.2, width: 0.49, height: 0.32, rotation: -2, presentation: 'plain' },
      { x: 0.52, y: 0.52, width: 0.4, height: 0.28, rotation: 2, presentation: 'plain' },
    ],
    textFields: [],
  },
  {
    id: 'scrapbook',
    name: 'Scrapbook Polaroids',
    tagline: 'Layered prints with your caption',
    decoration: 'scrapbook',
    cropBehavior: 'cover',
    bg: '#F5F0E5',
    fg: '#4C4239',
    accent: '#C49678',
    borderColor: 'rgba(90, 83, 76, 0.35)',
    footerText: 'A LITTLE KEEPSAKE',
    slots: [
      { x: 0.1, y: 0.16, width: 0.36, height: 0.26, rotation: -5, presentation: 'polaroid' },
      { x: 0.53, y: 0.22, width: 0.36, height: 0.25, rotation: 4, presentation: 'polaroid' },
      { x: 0.13, y: 0.52, width: 0.35, height: 0.25, rotation: 3, presentation: 'polaroid' },
      { x: 0.53, y: 0.56, width: 0.35, height: 0.24, rotation: -4, presentation: 'polaroid' },
    ],
    coupleSlots: [
      { x: 0.1, y: 0.19, width: 0.36, height: 0.39, rotation: -4, presentation: 'polaroid' },
      { x: 0.54, y: 0.35, width: 0.36, height: 0.39, rotation: 4, presentation: 'polaroid' },
    ],
    textFields: [
      { id: 'caption', label: 'Caption', placeholder: 'Write a little note…', defaultValue: 'our favorite little moments' },
    ],
  },
  {
    id: 'clean-modern',
    name: 'Photo Mosaic',
    tagline: 'Color portrait with mono snapshots',
    decoration: 'clean-modern',
    cropBehavior: 'cover',
    bg: '#F4F2ED',
    fg: '#262522',
    accent: '#5E6B63',
    borderColor: 'rgba(22, 20, 18, 0.18)',
    footerText: 'THE GOOD DAYS',
    slots: [
      { x: 0.32, y: 0.31, width: 0.4, height: 0.31, presentation: 'plain' },
      { x: 0.07, y: 0.16, width: 0.29, height: 0.17, presentation: 'plain', tone: 'mono' },
      { x: 0.65, y: 0.16, width: 0.28, height: 0.17, presentation: 'plain', tone: 'mono' },
      { x: 0.07, y: 0.68, width: 0.29, height: 0.17, presentation: 'plain', tone: 'mono' },
      { x: 0.65, y: 0.68, width: 0.28, height: 0.17, presentation: 'plain', tone: 'mono' },
    ],
    coupleSlots: [
      { x: 0.1, y: 0.22, width: 0.8, height: 0.43, presentation: 'plain' },
      { x: 0.22, y: 0.7, width: 0.56, height: 0.17, presentation: 'plain', tone: 'mono' },
    ],
    textFields: [
      { id: 'names', label: 'Names', placeholder: 'Two names', defaultValue: 'YOU + ME' },
      { id: 'date', label: 'Date', placeholder: 'A date to remember', defaultValue: 'A DAY TO KEEP' },
    ],
  },
  {
    id: 'double-grid',
    name: 'Pink Floral',
    tagline: 'Warm paper, petals & hearts',
    decoration: 'double-grid',
    cropBehavior: 'cover',
    bg: '#F8E7E8',
    fg: '#793D53',
    accent: '#C46E89',
    borderColor: 'rgba(121, 61, 83, 0.25)',
    footerText: 'BLOOM TOGETHER',
    slots: [
      { x: 0.1, y: 0.17, width: 0.36, height: 0.23, rotation: -3, presentation: 'rounded' },
      { x: 0.55, y: 0.16, width: 0.34, height: 0.28, rotation: 2, presentation: 'rounded' },
      { x: 0.12, y: 0.48, width: 0.34, height: 0.28, rotation: 2, presentation: 'rounded' },
      { x: 0.55, y: 0.53, width: 0.34, height: 0.22, rotation: -2, presentation: 'rounded' },
      { x: 0.35, y: 0.78, width: 0.3, height: 0.12, presentation: 'rounded' },
    ],
    coupleSlots: [
      { x: 0.11, y: 0.2, width: 0.35, height: 0.33, rotation: -3, presentation: 'rounded' },
      { x: 0.54, y: 0.42, width: 0.35, height: 0.33, rotation: 3, presentation: 'rounded' },
    ],
    textFields: [],
  },
  {
    id: 'cinema-letterbox',
    name: 'Love Letter',
    tagline: 'Warm stationery & layered prints',
    decoration: 'cinema-letterbox',
    cropBehavior: 'cover',
    bg: '#F4E9D1',
    fg: '#633C35',
    accent: '#A74F48',
    borderColor: 'rgba(99, 60, 53, 0.25)',
    footerText: 'SEALED WITH CARE',
    slots: [
      { x: 0.42, y: 0.2, width: 0.47, height: 0.27, rotation: 2, presentation: 'plain' },
      { x: 0.12, y: 0.38, width: 0.34, height: 0.21, rotation: -4, presentation: 'polaroid' },
      { x: 0.48, y: 0.55, width: 0.4, height: 0.23, rotation: -2, presentation: 'plain' },
      { x: 0.12, y: 0.68, width: 0.29, height: 0.18, rotation: 3, presentation: 'polaroid' },
    ],
    coupleSlots: [
      { x: 0.08, y: 0.25, width: 0.38, height: 0.34, rotation: -4, presentation: 'polaroid' },
      { x: 0.54, y: 0.4, width: 0.38, height: 0.34, rotation: 3, presentation: 'polaroid' },
    ],
    textFields: [
      { id: 'letter', label: 'Letter note', placeholder: 'A short note', defaultValue: 'always, in every little moment' },
    ],
  },
  {
    id: 'vintage-film',
    name: 'Camera & Film',
    tagline: 'Pink scrapbook with a film reel',
    decoration: 'vintage-film',
    cropBehavior: 'cover',
    bg: '#F7E5E8',
    fg: '#503D3C',
    accent: '#AD6269',
    borderColor: 'rgba(80, 61, 60, 0.35)',
    footerText: 'ROLLING MEMORIES',
    slots: [
      { x: 0.55, y: 0.18, width: 0.32, height: 0.15, rotation: -1, presentation: 'film' },
      { x: 0.55, y: 0.37, width: 0.32, height: 0.15, rotation: 1, presentation: 'film' },
      { x: 0.55, y: 0.56, width: 0.32, height: 0.15, rotation: -1, presentation: 'film' },
      { x: 0.55, y: 0.75, width: 0.32, height: 0.15, rotation: 1, presentation: 'film' },
    ],
    coupleSlots: [
      { x: 0.55, y: 0.23, width: 0.33, height: 0.25, presentation: 'film' },
      { x: 0.55, y: 0.57, width: 0.33, height: 0.25, presentation: 'film' },
    ],
    textFields: [],
  },
  {
    id: 'notebook-grid',
    name: 'Blueprint Notes',
    tagline: 'Architectural grid & ink accents',
    decoration: 'notebook-grid',
    cropBehavior: 'cover',
    bg: '#E8EFF2',
    fg: '#29475A',
    accent: '#467C91',
    borderColor: 'rgba(41, 71, 90, 0.25)',
    footerText: 'MOMENTS, MAPPED',
    slots: [
      { x: 0.11, y: 0.18, width: 0.35, height: 0.25, presentation: 'plain' },
      { x: 0.54, y: 0.18, width: 0.35, height: 0.25, presentation: 'plain' },
      { x: 0.11, y: 0.53, width: 0.35, height: 0.25, presentation: 'plain' },
      { x: 0.54, y: 0.53, width: 0.35, height: 0.25, presentation: 'plain' },
    ],
    coupleSlots: [
      { x: 0.1, y: 0.22, width: 0.36, height: 0.5, presentation: 'plain' },
      { x: 0.54, y: 0.22, width: 0.36, height: 0.5, presentation: 'plain' },
    ],
    textFields: [],
  },
  {
    id: 'postage-stamp',
    name: 'Postcard Duo',
    tagline: 'Two big prints & airmail details',
    decoration: 'postage-stamp',
    cropBehavior: 'cover',
    bg: '#F5F1E8',
    fg: '#384D65',
    accent: '#B84A39',
    borderColor: 'rgba(43, 76, 126, 0.35)',
    footerText: 'SENT WITH LOVE',
    slots: [
      { x: 0.08, y: 0.23, width: 0.4, height: 0.39, rotation: -2, presentation: 'polaroid' },
      { x: 0.52, y: 0.35, width: 0.4, height: 0.39, rotation: 2, presentation: 'polaroid' },
    ],
    coupleSlots: [
      { x: 0.08, y: 0.24, width: 0.4, height: 0.43, rotation: -2, presentation: 'polaroid' },
      { x: 0.52, y: 0.31, width: 0.4, height: 0.43, rotation: 2, presentation: 'polaroid' },
    ],
    textFields: [
      { id: 'postcard', label: 'Postcard message', placeholder: 'A tiny message', defaultValue: 'wish you were here' },
    ],
  },
  {
    id: 'duo-archive',
    name: 'Gallery Story',
    tagline: 'Modern editorial with a bold title',
    decoration: 'duo-archive',
    cropBehavior: 'cover',
    bg: '#EEEAE3',
    fg: '#2A2521',
    accent: '#3E5A50',
    borderColor: 'rgba(42, 37, 33, 0.35)',
    footerText: 'A STORY IN FOUR FRAMES',
    slots: [
      { x: 0.09, y: 0.2, width: 0.39, height: 0.31, presentation: 'plain' },
      { x: 0.53, y: 0.2, width: 0.38, height: 0.2, presentation: 'plain' },
      { x: 0.53, y: 0.48, width: 0.38, height: 0.2, presentation: 'plain' },
      { x: 0.2, y: 0.65, width: 0.63, height: 0.19, presentation: 'plain' },
    ],
    coupleSlots: [
      { x: 0.1, y: 0.22, width: 0.37, height: 0.5, presentation: 'plain' },
      { x: 0.53, y: 0.22, width: 0.37, height: 0.5, presentation: 'plain' },
    ],
    textFields: [
      { id: 'title', label: 'Title', placeholder: 'Give your story a title', defaultValue: 'THE TWO OF US' },
    ],
  },
];

export const FRAME_MAP: Record<FrameId, FrameSpec> = FRAMES.reduce(
  (acc, frame) => {
    acc[frame.id] = frame;
    return acc;
  },
  {} as Record<FrameId, FrameSpec>,
);

export function getFrameSpec(id?: string | null): FrameSpec {
  if (id && id in FRAME_MAP) {
    return FRAME_MAP[id as FrameId];
  }
  return FRAMES[0];
}

export function getFrameTextDefaults(frame: FrameSpec): Record<string, string> {
  return Object.fromEntries(frame.textFields.map((field) => [field.id, field.defaultValue]));
}

export function getFrameBackgroundSvg(frame: FrameSpec): string {
  let pattern = '';
  switch (frame.decoration) {
    case 'classic-instant':
      pattern = `<pattern id="paper" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="24" height="48" fill="#E9F1F8"/><rect x="24" width="24" height="48" fill="#F8FAFC"/><path d="M0 24h48" stroke="#E1EBF4" stroke-width="8"/></pattern>`;
      break;
    case 'scrapbook':
      pattern = `<pattern id="paper" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M0 8h42M0 30h42" stroke="#B89F83" stroke-width="1" opacity=".17"/><circle cx="7" cy="19" r="1.2" fill="#91785D" opacity=".2"/></pattern>`;
      break;
    case 'clean-modern':
      pattern = `<pattern id="paper" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#64736A" opacity=".14"/></pattern>`;
      break;
    case 'double-grid':
      pattern = `<pattern id="paper" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M0 35L35 0" stroke="#C46E89" stroke-width="2" opacity=".12"/><circle cx="8" cy="10" r="2" fill="#fff" opacity=".6"/></pattern>`;
      break;
    case 'cinema-letterbox':
      pattern = `<pattern id="paper" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 12h44M0 36h44" stroke="#8D6856" stroke-width="1.2" opacity=".17"/><circle cx="8" cy="23" r="1" fill="#775649" opacity=".14"/></pattern>`;
      break;
    case 'vintage-film':
      pattern = `<pattern id="paper" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M-10 46L46-10M14 56L56 14" stroke="#B86F78" stroke-width="3" opacity=".1"/><circle cx="34" cy="34" r="2" fill="#fff" opacity=".4"/></pattern>`;
      break;
    case 'notebook-grid':
      pattern = `<pattern id="paper" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#78A3B4" stroke-width="1.5" opacity=".28"/></pattern>`;
      break;
    case 'postage-stamp':
      pattern = `<pattern id="paper" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 12h48M0 36h48" stroke="#7186A0" stroke-width="1" opacity=".13"/><circle cx="24" cy="24" r="1.4" fill="#A74F48" opacity=".2"/></pattern>`;
      break;
    case 'duo-archive':
      pattern = `<linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#C8BFAF" stop-opacity=".12"/></linearGradient>`;
      break;
    case 'torn-paper':
      pattern = `<pattern id="paper" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r="1" fill="#61584D" opacity=".1"/><circle cx="19" cy="22" r="1" fill="#fff" opacity=".45"/></pattern>`;
      break;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400" width="1000" height="1400"><defs>${pattern}</defs><rect width="1000" height="1400" fill="${frame.bg}"/><rect width="1000" height="1400" fill="url(#paper)"/></svg>`;
}

export function getFrameBackgroundDataUrl(frame: FrameSpec): string {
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

function flower(x: number, y: number, color: string, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}" stroke="#fff" stroke-width="3">
    <path d="M0-28C22-62 45-28 18-8C55-11 48 25 8 15C28 49-7 58-15 17C-34 51-61 24-23 5C-63-3-47-39-12-17Z"/>
    <circle r="9" fill="#E8C77A" stroke="none"/>
  </g>`;
}

export function getFrameOverlaySvg(
  frame: FrameSpec,
  textValues: Record<string, string> = {},
): string {
  const field = (id: string) => escapeXml(textValues[id] || frame.textFields.find((item) => item.id === id)?.defaultValue || '');
  const commonFooter = `<text x="500" y="1350" text-anchor="middle" fill="${frame.fg}" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="3">${escapeXml(frame.footerText)}</text>`;
  let artwork = '';

  switch (frame.decoration) {
    case 'torn-paper':
      artwork = `<path d="M20 35l38-10 42 13 40-12 44 14 48-15 47 14 45-12 48 13 45-14 46 12 45-11 48 13 48-11 45 12 46-9" fill="none" stroke="#C9C1B5" stroke-width="8" opacity=".8"/>`;
      break;
    case 'classic-instant':
      artwork = `<text x="500" y="112" text-anchor="middle" fill="${frame.fg}" font-family="Arial, sans-serif" font-size="88" font-weight="800" letter-spacing="8">11:11</text>
        <path d="M130 151C101 131 68 87 85 73C104 58 133 105 130 151Z" fill="#AAC9DE" stroke="#fff" stroke-width="6"/>
        <path d="M130 151C159 131 192 87 175 73C156 58 127 105 130 151Z" fill="#AAC9DE" stroke="#fff" stroke-width="6"/>
        <path d="M130 137l24 14-24 18-24-18z" fill="#6E9EC1" stroke="#fff" stroke-width="5"/>
        <path d="M118 160l-27 70 27-9 24-58m-4-3 40 70 17-17-40-62" fill="#8BB7D4" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>
        ${flower(880, 120, '#85AFCB', 0.8)}${flower(470, 1240, '#85AFCB', 0.62)}
        <path d="M760 1120c28-42 45-42 72 0-27 39-44 39-72 0m72 0c28-42 45-42 72 0-27 39-44 39-72 0" fill="none" stroke="#729FC1" stroke-width="8"/>`;
      break;
    case 'scrapbook':
      artwork = `<path d="M110 100l65 25-42 80-65-25zM810 103l65-24 34 82-66 26z" fill="#D6B79A" opacity=".8"/>
        <text x="500" y="1280" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="32" font-style="italic">${field('caption')}</text>
        <path d="M130 890c18-30 52-28 62 4-5 28-29 46-62 65-32-19-57-37-62-65 10-32 44-34 62-4z" fill="#C77B75"/>`;
      break;
    case 'clean-modern':
      artwork = `<rect x="95" y="74" width="810" height="48" rx="8" fill="#252522"/>
        <text x="500" y="108" text-anchor="middle" fill="#F7F5F0" font-family="Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="4">${field('names')}</text>
        <text x="500" y="1300" text-anchor="middle" fill="${frame.fg}" font-family="Arial, sans-serif" font-size="24" letter-spacing="3">${field('date')}</text>`;
      break;
    case 'double-grid':
      artwork = `<path d="M110 105c16-34 53-34 67 0 14-34 51-34 67 0 0 36-67 78-67 78s-67-42-67-78z" fill="#D47C92"/>
        ${flower(850, 117, '#D88CA0', 0.66)}${flower(126, 1235, '#E0A2A9', 0.72)}
        <path d="M790 1080l14 25 28 4-21 20 5 28-26-13-25 13 5-28-20-20 27-4z" fill="#F4B9C1"/>
        <path d="M280 1060c10-20 34-18 40 4-4 18-20 28-40 42-19-14-36-24-40-42 6-22 30-24 40-4z" fill="#C76883"/>`;
      break;
    case 'cinema-letterbox':
      artwork = `<path d="M0 0h1000v45H0zM0 1030h1000v10H0z" fill="#80534A" opacity=".14"/>
        <path d="M90 100l58 46 57-46" fill="none" stroke="#A74F48" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M850 115c13-23 38-20 43 4-3 20-21 30-43 45-21-15-39-25-43-45 5-24 30-27 43-4z" fill="#A74F48"/>
        <text x="500" y="1270" text-anchor="middle" fill="${frame.fg}" font-family="Georgia, serif" font-size="30" font-style="italic">${field('letter')}</text>
        <path d="M120 1115c115 35 230 35 345 0" fill="none" stroke="#B97A63" stroke-width="5" stroke-dasharray="4 14"/>`;
      break;
    case 'vintage-film':
      artwork = `<rect x="92" y="245" width="355" height="760" rx="42" fill="#D7C8B2" stroke="#8C7772" stroke-width="18"/>
        <rect x="125" y="278" width="289" height="344" rx="16" fill="#B7A598" stroke="#806D66" stroke-width="8"/>
        <circle cx="270" cy="767" r="95" fill="#B7A598" stroke="#806D66" stroke-width="16"/>
        <circle cx="270" cy="767" r="56" fill="#85756D"/>
        <circle cx="392" cy="675" r="25" fill="#85756D"/><circle cx="392" cy="745" r="17" fill="#85756D"/>
        <circle cx="392" cy="805" r="12" fill="#85756D"/>
        <text x="270" y="930" text-anchor="middle" fill="#594B47" font-family="Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="6">SNAP</text>
        <path d="M130 1100c30-50 72-50 102 0m-102 0c30 50 72 50 102 0" fill="none" stroke="#B86F78" stroke-width="9"/>`;
      break;
    case 'notebook-grid':
      artwork = `<defs><pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse"><path d="M34 0H0V34" fill="none" stroke="#A9C3CC" stroke-width="2" opacity=".45"/></pattern></defs>
        <rect x="0" y="0" width="1000" height="1400" fill="url(#grid)"/>
        <path d="M48 120h110m-24-24 24 24-24 24" fill="none" stroke="${frame.accent}" stroke-width="8" stroke-linecap="round"/>
        <circle cx="830" cy="117" r="46" fill="none" stroke="${frame.accent}" stroke-width="7"/><path d="M806 117h48m-24-24v48" stroke="${frame.accent}" stroke-width="6"/>`;
      break;
    case 'postage-stamp':
      artwork = `<rect x="38" y="58" width="924" height="1270" rx="24" fill="none" stroke="${frame.accent}" stroke-width="8" stroke-dasharray="2 18" stroke-linecap="round"/>
        <path d="M800 78h130v150H800z" fill="none" stroke="${frame.accent}" stroke-width="5"/>
        <path d="M820 98h90v110h-90z" fill="none" stroke="${frame.accent}" stroke-width="3"/>
        <path d="M836 150c9-18 27-16 31 3-2 15-15 23-31 34-15-11-28-19-31-34 4-19 22-21 31-3z" fill="${frame.accent}"/>
        <text x="180" y="1270" fill="${frame.fg}" font-family="Georgia, serif" font-size="30" font-style="italic">${field('postcard')}</text>`;
      break;
    case 'duo-archive':
      artwork = `<rect x="0" y="0" width="1000" height="160" fill="${frame.accent}"/>
        <text x="70" y="106" fill="#F4F0E8" font-family="Arial, sans-serif" font-size="45" font-weight="700" letter-spacing="6">${field('title')}</text>
        <path d="M80 1210h840" stroke="${frame.accent}" stroke-width="4"/>
        <text x="500" y="1270" text-anchor="middle" fill="${frame.fg}" font-family="Arial, sans-serif" font-size="22" letter-spacing="5">PORTRAITS / TWO CITIES</text>`;
      break;
  }

  if (frame.decoration !== 'classic-instant' && frame.decoration !== 'clean-modern' && frame.decoration !== 'duo-archive') {
    artwork += commonFooter;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1400" width="1000" height="1400">${artwork}</svg>`;
}

export function getFrameOverlayDataUrl(frame: FrameSpec, textValues?: Record<string, string>): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getFrameOverlaySvg(frame, textValues))}`;
}
