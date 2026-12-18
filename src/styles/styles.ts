export type FabricRole = 'wood' | 'woodDark' | 'fabric' | 'fabric2' | 'accent' | 'leather';
export type FeatureMaterial = 'paint' | 'slat' | 'brick' | 'marble' | 'flute' | 'cane';
export interface FeatureDef { m: FeatureMaterial; c: string }

export interface Style {
  name: string;
  note: string;
  floorLiving: string; floorBed: string; floorWet: string; wall: string;
  wood: string; woodDark: string; fabric: string; fabric2: string; accent: string; metal: string; leather: string;
  /** Texture generator name per material role. */
  maps: Record<FabricRole, string>;
  floors: { liv: string; bed: string };
  legs: 'taper' | 'block' | 'hair' | 'brass' | 'slim';
  legH: number;
  sofaSeat: number;
  sofaRole: string;
  plinth: boolean;
  tuft: boolean;
  tableTop: string;
  chairSeat: string;
  chairBack: 'slat' | 'solid' | 'padded' | 'cane';
  bed: 'panel' | 'slat' | 'frame' | 'tufted' | 'simple' | 'cane';
  front: { color: string; map: string | null; type: 'flat' | 'slat' | 'fluted' | 'cane'; handle: 'wood' | 'bar' | 'brass' | null };
  feat: { tv: FeatureDef | null; bed: FeatureDef | null };
  curtain: { c: string; rod: string };
  art: { k: string; frame: 'wood' | 'woodDark' | 'black' | 'metal' };
  rug: string;
  counter: { color: string; map: string | null };
  pot: string;
  basket?: boolean;
  leafy?: boolean;
  metalP: { m: number; r: number };
  sun: string;
}

export const STYLES = {
  scandi: {
    name: 'Scandinavian', note: 'Pale oak planks, grey porcelain tile, bouclé-free linen sofas on tapered legs, a sage feature wall and sheer white curtains. Bright and airy.',
    floorLiving: '#d9d5cd', floorBed: '#dcc196', floorWet: '#ced6d9', wall: '#f4f3ef', wood: '#e0c294', woodDark: '#b48b58', fabric: '#9ba4a9', fabric2: '#ece6da', accent: '#7fa3a1', metal: '#c9c9c9', leather: '#b08a63',
    maps: { wood: 'oak', woodDark: 'walnut', fabric: 'linen', fabric2: 'linen', accent: 'linen', leather: 'leather' }, floors: { liv: 'tile60', bed: 'plankNarrow' },
    legs: 'taper', legH: 170, sofaSeat: 430, sofaRole: 'fabric', plinth: false, tuft: false, tableTop: 'wood', chairSeat: 'wood', chairBack: 'slat', bed: 'panel',
    front: { color: '#f2f0ea', map: null, type: 'flat', handle: 'wood' }, feat: { tv: { m: 'paint', c: '#a9c1b7' }, bed: { m: 'paint', c: '#e6dccd' } },
    curtain: { c: '#f1efe9', rod: '#c9c9c9' }, art: { k: 'artGeo', frame: 'wood' }, rug: 'rugGeo', counter: { color: '#efeeeb', map: null }, pot: '#f1f1ee', metalP: { m: 0.25, r: 0.45 }, sun: '#fff6e8',
  },
  japandi: {
    name: 'Japandi', note: 'Wide oak boards, microcement floors, low walnut furniture on chunky legs, slatted feature wall and warm linen drapes. Calm and low-clutter.',
    floorLiving: '#cfc2ad', floorBed: '#c19c6c', floorWet: '#cbc5ba', wall: '#ece4d6', wood: '#c29a68', woodDark: '#7a5638', fabric: '#d9cdb9', fabric2: '#8c917a', accent: '#5f6b52', metal: '#3a3a3a', leather: '#8c6a45',
    maps: { wood: 'oak', woodDark: 'walnut', fabric: 'linen', fabric2: 'linen', accent: 'linen', leather: 'leather' }, floors: { liv: 'floorMicro', bed: 'plankWide' },
    legs: 'block', legH: 90, sofaSeat: 380, sofaRole: 'fabric', plinth: true, tuft: false, tableTop: 'woodDark', chairSeat: 'wood', chairBack: 'solid', bed: 'slat',
    front: { color: '#c19a6b', map: 'oak', type: 'slat', handle: null }, feat: { tv: { m: 'slat', c: '#7a5a3b' }, bed: { m: 'paint', c: '#cbbfa9' } },
    curtain: { c: '#e3d8c4', rod: '#5a4636' }, art: { k: 'artZen', frame: 'woodDark' }, rug: 'rugZen', counter: { color: '#e4ddd0', map: null }, pot: '#c9b59a', metalP: { m: 0.2, r: 0.6 }, sun: '#ffe9c8',
  },
  industrial: {
    name: 'Industrial', note: 'Polished concrete, dark timber floors, an exposed-brick feature wall, tan leather sofas on hairpin legs and black metal accents.',
    floorLiving: '#8e9092', floorBed: '#6a5645', floorWet: '#6f7377', wall: '#c4c5c6', wood: '#8a6544', woodDark: '#3f2e22', fabric: '#454a4e', fabric2: '#72777c', accent: '#c1783a', metal: '#1c1c1c', leather: '#9a5e34',
    maps: { wood: 'walnut', woodDark: 'walnut', fabric: 'linen', fabric2: 'linen', accent: 'linen', leather: 'leather' }, floors: { liv: 'floorConcrete', bed: 'plankDark' },
    legs: 'hair', legH: 130, sofaSeat: 450, sofaRole: 'leather', plinth: false, tuft: false, tableTop: 'woodDark', chairSeat: 'leather', chairBack: 'solid', bed: 'frame',
    front: { color: '#3a3e42', map: null, type: 'flat', handle: 'bar' }, feat: { tv: { m: 'brick', c: '#ffffff' }, bed: { m: 'paint', c: '#5d6266' } },
    curtain: { c: '#555a5f', rod: '#1c1c1c' }, art: { k: 'artInd', frame: 'black' }, rug: 'rugVintage', counter: { color: '#3d4043', map: 'concrete' }, pot: '#242628', metalP: { m: 0.65, r: 0.4 }, sun: '#f1f5ff',
  },
  luxe: {
    name: 'Modern Luxe', note: 'Veined marble floors, walnut herringbone-look planks, navy velvet with brass legs, fluted walls and floor-length navy drapes.',
    floorLiving: '#d6d0c6', floorBed: '#9b7d5d', floorWet: '#dcd8d2', wall: '#d9cfc2', wood: '#6a4a34', woodDark: '#2d1f16', fabric: '#2f4058', fabric2: '#d3c3a8', accent: '#b8924a', metal: '#c49a4a', leather: '#3b2a22',
    maps: { wood: 'walnut', woodDark: 'walnut', fabric: 'velvet', fabric2: 'velvet', accent: 'velvet', leather: 'leather' }, floors: { liv: 'floorMarble', bed: 'plankGloss' },
    legs: 'brass', legH: 140, sofaSeat: 440, sofaRole: 'fabric', plinth: false, tuft: true, tableTop: 'marble', chairSeat: 'fabric', chairBack: 'padded', bed: 'tufted',
    front: { color: '#4b3526', map: 'walnut', type: 'fluted', handle: 'brass' }, feat: { tv: { m: 'marble', c: '#e8e3db' }, bed: { m: 'flute', c: '#2f4058' } },
    curtain: { c: '#2f4058', rod: '#c49a4a' }, art: { k: 'artLuxe', frame: 'metal' }, rug: 'rugLuxe', counter: { color: '#efebe4', map: 'marble' }, pot: '#c49a4a', metalP: { m: 0.8, r: 0.28 }, sun: '#ffedd0',
  },
  minimal: {
    name: 'Minimalist White', note: 'Large pale tiles, whitewashed boards, all-white walls, handle-less cabinets on slim legs and a single black-framed print.',
    floorLiving: '#e7e7e5', floorBed: '#e2ddd3', floorWet: '#e3e6e7', wall: '#ffffff', wood: '#e9e3d9', woodDark: '#c4bcae', fabric: '#f0f0ee', fabric2: '#c3c7ca', accent: '#222222', metal: '#8a8a8a', leather: '#d0c7ba',
    maps: { wood: 'whiteoak', woodDark: 'whiteoak', fabric: 'linen', fabric2: 'linen', accent: 'linen', leather: 'leather' }, floors: { liv: 'floorBig', bed: 'plankWhite' },
    legs: 'slim', legH: 120, sofaSeat: 420, sofaRole: 'fabric', plinth: false, tuft: false, tableTop: 'white', chairSeat: 'white', chairBack: 'solid', bed: 'simple',
    front: { color: '#f6f6f4', map: null, type: 'flat', handle: null }, feat: { tv: { m: 'paint', c: '#ececea' }, bed: null },
    curtain: { c: '#fafafa', rod: '#8a8a8a' }, art: { k: 'artMin', frame: 'black' }, rug: 'rugPlain', counter: { color: '#fafafa', map: null }, pot: '#ffffff', metalP: { m: 0.5, r: 0.35 }, sun: '#ffffff',
  },
  bio: {
    name: 'Biophilic Earth', note: 'Terracotta tiles, warm timber, bouclé in sage green, cane-front cabinets and headboard wall, jute rugs and lots of leaves.',
    floorLiving: '#c98f6a', floorBed: '#ad8258', floorWet: '#b7c0b1', wall: '#e9eddf', wood: '#b08458', woodDark: '#5d4630', fabric: '#7d906b', fabric2: '#e3d6bb', accent: '#3f6b45', metal: '#5a4a3a', leather: '#9a6a42',
    maps: { wood: 'oak', woodDark: 'walnut', fabric: 'boucle', fabric2: 'linen', accent: 'boucle', leather: 'leather' }, floors: { liv: 'floorTerra', bed: 'plankWide' },
    legs: 'taper', legH: 150, sofaSeat: 400, sofaRole: 'fabric', plinth: false, tuft: false, tableTop: 'wood', chairSeat: 'cane', chairBack: 'cane', bed: 'cane',
    front: { color: '#dcc79f', map: null, type: 'cane', handle: 'wood' }, feat: { tv: { m: 'paint', c: '#6f8660' }, bed: { m: 'cane', c: '#dcc79f' } },
    curtain: { c: '#cfd9bd', rod: '#5d4630' }, art: { k: 'artBot', frame: 'wood' }, rug: 'rugJute', counter: { color: '#e9e5d9', map: null }, pot: '#9a6c48', basket: true, leafy: true, metalP: { m: 0.2, r: 0.6 }, sun: '#fff1d6',
  },
} satisfies Record<string, Style>;

export type StyleKey = keyof typeof STYLES;
export const STYLE_KEYS = Object.keys(STYLES) as StyleKey[];
export const isStyleKey = (k: unknown): k is StyleKey => typeof k === 'string' && k in STYLES;

/** Current style + optional user wall colour. Builders read this, so rebuild furniture after changing it. */
export const styleState: { key: StyleKey; wallOverride: string | null } = { key: 'scandi', wallOverride: null };
export const S = (): Style => STYLES[styleState.key];
