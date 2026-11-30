import type { FengShuiElement } from '@ptrangsuc/shared-types';
import braceletPricing from '../../../../packages/shared-types/src/bracelet-pricing.json' with { type: 'json' };

export type SecondaryPattern = 'alternate' | 'every-third' | 'symmetric' | 'random';
export type CharmPosition = 'bottom' | 'top' | 'side';

export interface BraceletStone {
  id: string;
  name: string;
  colorHex: string;
  pricePerBead: number;
  element: FengShuiElement;
  meaning: string;
  texture: 'strawberry' | 'banded' | 'smooth' | 'rutilated' | 'matte';
}

export interface BraceletCharm {
  id: string;
  name: string;
  price: number;
  metal: string;
  meaning: string;
  type: 'none' | 'dong-dieu' | 'hoa-sen' | 'ty-huu';
}

export interface BraceletDesign {
  wristSizeMm: number;
  beadSizeMm: number;
  primaryStoneId: string;
  secondaryStoneId: string;
  useSecondaryStone: boolean;
  secondaryPattern: SecondaryPattern;
  charmId: string;
  charmPosition: CharmPosition;
  spacerMetal: 'none' | 'gold-18k' | 'silver-925';
  cordType: 'elastic' | 'paracord';
  beadOverrides: Record<number, string>;
  showOnWrist: boolean;
  autoRotate: boolean;
  colorFilter: string;
  elementFilter: FengShuiElement | 'all';
}

export interface BraceletBead {
  index: number;
  stone: BraceletStone;
  isCharmPosition: boolean;
}

export interface BraceletPrice {
  primaryCount: number;
  secondaryCount: number;
  stoneTotal: number;
  charmTotal: number;
  spacerTotal: number;
  craftFee: number;
  total: number;
}

export const BRACELET_CRAFT_FEE = braceletPricing.craftFee;

export function calculateBeadCount(wristSizeMm: number, beadSizeMm: number): number {
  if (!Number.isFinite(wristSizeMm) || wristSizeMm <= 0) throw new RangeError('Chu vi cổ tay không hợp lệ.');
  if (!Number.isFinite(beadSizeMm) || beadSizeMm <= 0) throw new RangeError('Đường kính hạt không hợp lệ.');
  return Math.max(12, Math.min(32, Math.round((wristSizeMm + 12) / beadSizeMm)));
}

export function calculateBraceletRadiusMm(wristSizeMm: number): number {
  if (!Number.isFinite(wristSizeMm) || wristSizeMm <= 0) throw new RangeError('Chu vi cổ tay không hợp lệ.');
  return (wristSizeMm + 12) / (Math.PI * 2);
}

export function buildBraceletBeads(
  design: BraceletDesign,
  stones: BraceletStone[],
  charm: BraceletCharm,
): BraceletBead[] {
  const primary = stones.find((stone) => stone.id === design.primaryStoneId) ?? stones[0];
  const secondary = stones.find((stone) => stone.id === design.secondaryStoneId) ?? primary;
  if (!primary) throw new Error('Danh mục đá đang trống.');

  const count = calculateBeadCount(design.wristSizeMm, design.beadSizeMm);
  const charmIndex = charm.type === 'none'
    ? -1
    : design.charmPosition === 'top'
      ? Math.floor(count / 2)
      : design.charmPosition === 'side'
        ? Math.floor(count / 4)
        : 0;
  const beadSlots = Array.from({ length: count }, (_, index) => index)
    .filter((index) => index !== charmIndex);

  return Array.from({ length: count }, (_, index) => {
    if (index === charmIndex) return { index, stone: primary, isCharmPosition: true };

    const position = beadSlots.indexOf(index);
    let isSecondary = false;
    if (design.useSecondaryStone && secondary && secondary.id !== primary.id) {
      switch (design.secondaryPattern) {
        case 'alternate':
          isSecondary = position % 2 === 1;
          break;
        case 'every-third':
          isSecondary = position % 3 === 2;
          break;
        case 'symmetric': {
          const middle = (beadSlots.length - 1) / 2;
          isSecondary = Math.round(Math.abs(position - middle)) % 4 === 1;
          break;
        }
        case 'random':
          isSecondary = seededValue(index + 1) < 0.25;
          break;
      }
    }

    const selected = design.beadOverrides[index]
      ? stones.find((stone) => stone.id === design.beadOverrides[index])
      : undefined;
    return {
      index,
      stone: selected ?? (isSecondary ? secondary : primary),
      isCharmPosition: false,
    };
  });
}

export function calculateBraceletPrice(
  beads: BraceletBead[],
  charm: BraceletCharm,
  craftFee = BRACELET_CRAFT_FEE,
  primaryStoneId?: string,
): BraceletPrice {
  const stones = beads.filter((bead) => !bead.isCharmPosition);
  const primaryCount = primaryStoneId
    ? stones.filter((bead) => bead.stone.id === primaryStoneId).length
    : stones.length;
  const stoneTotal = stones.reduce((total, bead) => total + bead.stone.pricePerBead, 0);
  const charmTotal = charm.type === 'none' ? 0 : charm.price;

  return {
    primaryCount,
    secondaryCount: stones.length - primaryCount,
    stoneTotal,
    charmTotal,
    spacerTotal: 0,
    craftFee,
    total: stoneTotal + charmTotal + craftFee,
  };
}

export function getCompatibleElements(beads: BraceletBead[]): FengShuiElement[] {
  const elements = new Set(beads.filter((bead) => !bead.isCharmPosition).map((bead) => bead.stone.element));
  return ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'].filter((element) =>
    elements.has(element as FengShuiElement),
  ) as FengShuiElement[];
}

export function encodeBraceletDesign(design: BraceletDesign): string {
  return encodeBase64Url(JSON.stringify(design));
}

export function decodeBraceletDesign(value: string): BraceletDesign {
  const parsed: unknown = JSON.parse(decodeBase64Url(value));
  if (!isBraceletDesign(parsed)) throw new TypeError('Liên kết thiết kế vòng không hợp lệ.');
  return parsed;
}

function isBraceletDesign(value: unknown): value is BraceletDesign {
  if (!value || typeof value !== 'object') return false;
  const design = value as Partial<BraceletDesign>;
  const wristSizeMm = design.wristSizeMm;
  const beadSizeMm = design.beadSizeMm;
  const overrides = design.beadOverrides;
  return typeof wristSizeMm === 'number'
    && Number.isFinite(wristSizeMm)
    && wristSizeMm >= 140
    && wristSizeMm <= 200
    && (wristSizeMm - 140) % 5 === 0
    && typeof beadSizeMm === 'number'
    && [6, 8, 10, 12].includes(beadSizeMm)
    && typeof design.primaryStoneId === 'string'
    && typeof design.secondaryStoneId === 'string'
    && typeof design.useSecondaryStone === 'boolean'
    && ['alternate', 'every-third', 'symmetric', 'random'].includes(String(design.secondaryPattern))
    && typeof design.charmId === 'string'
    && ['bottom', 'top', 'side'].includes(String(design.charmPosition))
    && ['none', 'gold-18k', 'silver-925'].includes(String(design.spacerMetal))
    && ['elastic', 'paracord'].includes(String(design.cordType))
    && Boolean(overrides)
    && typeof overrides === 'object'
    && !Array.isArray(overrides)
    && Object.entries(overrides).every(([index, stoneId]) =>
      Number.isInteger(Number(index)) && Number(index) >= 0 && Number(index) < 32 && typeof stoneId === 'string',
    )
    && typeof design.showOnWrist === 'boolean'
    && typeof design.autoRotate === 'boolean'
    && typeof design.colorFilter === 'string'
    && ['all', 'METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'].includes(String(design.elementFilter));
}

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function seededValue(seed: number): number {
  let value = seed + 0x6d2b79f5;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
}
