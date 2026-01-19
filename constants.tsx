
import React from 'react';
import { Tool, ToolType, TagSymbol } from './types';

/**
 * Tag weapons (Instruments): 10c base and 30% increase per level requirement
 * Formula: Math.round(10 * Math.pow(1.3, level - 1))
 */
export const INSTRUMENTS: Tool[] = [
  { id: 'i1', name: 'Crayon', levelRequired: 1, type: ToolType.TAG, power: 1, maturationMs: 5 * 60 * 1000, cost: 10, fatigueCost: 0 },
  { id: 'i2', name: 'Pencil', levelRequired: 2, type: ToolType.TAG, power: 2, maturationMs: 10 * 60 * 1000, cost: 13, fatigueCost: 0 },
  { id: 'i3', name: 'Biro', levelRequired: 3, type: ToolType.TAG, power: 3, maturationMs: 20 * 60 * 1000, cost: 17, fatigueCost: 0 },
  { id: 'i4', name: 'Fountain Pen', levelRequired: 4, type: ToolType.TAG, power: 4, maturationMs: 40 * 60 * 1000, cost: 22, fatigueCost: 0 },
  { id: 'i5', name: 'Highlighter', levelRequired: 5, type: ToolType.TAG, power: 5, maturationMs: 60 * 60 * 1000, cost: 29, fatigueCost: 0 },
  { id: 'i6', name: 'Sharpie', levelRequired: 6, type: ToolType.TAG, power: 6, maturationMs: 2 * 60 * 60 * 1000, cost: 37, fatigueCost: 0 },
  { id: 'i7', name: 'Nail Varnish', levelRequired: 7, type: ToolType.TAG, power: 7, maturationMs: 4 * 60 * 60 * 1000, cost: 48, fatigueCost: 0 },
  { id: 'i8', name: 'Spray Paint', levelRequired: 8, type: ToolType.TAG, power: 8, maturationMs: 8 * 60 * 60 * 1000, cost: 63, fatigueCost: 0 },
  { id: 'i9', name: 'Pink Paint Can', levelRequired: 9, type: ToolType.TAG, power: 9, maturationMs: 12 * 60 * 60 * 1000, cost: 82, fatigueCost: 0 },
  { id: 'i10', name: 'Blue Paint Can', levelRequired: 10, type: ToolType.TAG, power: 10, maturationMs: 24 * 60 * 60 * 1000, cost: 106, fatigueCost: 0 },
  { id: 'i11', name: 'Black Paint Can', levelRequired: 11, type: ToolType.TAG, power: 11, maturationMs: 36 * 60 * 60 * 1000, cost: 138, fatigueCost: 0 },
  { id: 'i12', name: 'Dog Poo', levelRequired: 12, type: ToolType.TAG, power: 12, maturationMs: 48 * 60 * 60 * 1000, cost: 179, fatigueCost: 0 },
  { id: 'i13', name: 'Fence Stainer', levelRequired: 13, type: ToolType.TAG, power: 13, maturationMs: 72 * 60 * 60 * 1000, cost: 233, fatigueCost: 0 },
  { id: 'i14', name: 'Tar', levelRequired: 14, type: ToolType.TAG, power: 14, maturationMs: 96 * 60 * 60 * 1000, cost: 303, fatigueCost: 0 },
  { id: 'i15', name: 'Nuclear Waste', levelRequired: 15, type: ToolType.TAG, power: 15, maturationMs: 168 * 60 * 60 * 1000, cost: 394, fatigueCost: 0 },
];

export const generateTagSymbols = (): TagSymbol[] => {
  const icons = [
    '😂', '☕', '🐽', '🦷', '😍',
    '🤢', '👺', '⭐', '💩', '🧶',
    '😠', '👍', '💫', '😎', '😇',
    '🤓', '🎅', '🤑', '🤥', '👮'
  ];

  const symbols: TagSymbol[] = [];
  let currentCost = 10;
  for (let i = 0; i < 20; i++) {
    symbols.push({
      name: icons[i],
      levelRequired: i + 1,
      cost: Math.round(currentCost)
    });
    currentCost *= 1.4; // 40% increase per level
  }
  return symbols;
};

export const TAG_SYMBOLS_LIST = generateTagSymbols();
export const TAG_SYMBOLS = TAG_SYMBOLS_LIST.map(s => s.name);

/**
 * Cleaning tools: 10c base and 30% increase per level requirement
 */
export const CLEANING_TOOLS: Tool[] = [
  { id: 'c1', name: 'Wet Tissue', levelRequired: 1, type: ToolType.CLEAN, power: 1, cost: 10, fatigueCost: 0 },
  { id: 'c2', name: 'Yellow Sponge', levelRequired: 2, type: ToolType.CLEAN, power: 1.5, cost: 13, fatigueCost: 0 },
  { id: 'c3', name: 'Soapy Water', levelRequired: 3, type: ToolType.CLEAN, power: 2, cost: 17, fatigueCost: 0 },
  { id: 'c4', name: 'Scouring Pad', levelRequired: 4, type: ToolType.CLEAN, power: 3, cost: 22, fatigueCost: 0 },
  { id: 'c5', name: 'Scrubbing Brush', levelRequired: 5, type: ToolType.CLEAN, power: 4, cost: 29, fatigueCost: 0 },
  { id: 'c6', name: 'Steel Wool', levelRequired: 6, type: ToolType.CLEAN, power: 5, cost: 37, fatigueCost: 0 },
  { id: 'c7', name: 'Solvent Wipe', levelRequired: 7, type: ToolType.CLEAN, power: 6, cost: 48, fatigueCost: 0 },
  { id: 'c8', name: 'Bleach Spray', levelRequired: 8, type: ToolType.CLEAN, power: 7, cost: 63, fatigueCost: 0 },
  { id: 'c9', name: 'Paint Stripper', levelRequired: 9, type: ToolType.CLEAN, power: 8, cost: 82, fatigueCost: 0 },
  { id: 'c10', name: 'Degreaser Gel', levelRequired: 10, type: ToolType.CLEAN, power: 9, cost: 106, fatigueCost: 0 },
  { id: 'c11', name: 'Electric Buffer', levelRequired: 11, type: ToolType.CLEAN, power: 10, cost: 138, fatigueCost: 0 },
  { id: 'c12', name: 'Jet Wash', levelRequired: 12, type: ToolType.CLEAN, power: 12, cost: 179, fatigueCost: 0 },
  { id: 'c13', name: 'Sandblaster', levelRequired: 13, type: ToolType.CLEAN, power: 14, cost: 233, fatigueCost: 0 },
  { id: 'c14', name: 'Blow Torch', levelRequired: 14, type: ToolType.CLEAN, power: 16, cost: 303, fatigueCost: 0 },
  { id: 'c15', name: 'Industrial Acid', levelRequired: 15, type: ToolType.CLEAN, power: 20, cost: 394, fatigueCost: 0 },
];

export const ITEM_DEFINITIONS: Record<string, { name: string, description: string, icon: string, color: string }> = {
    'choco_1': { name: 'Bit of Chocolate', description: 'Removes 5 mins of fatigue', icon: '🍫', color: 'bg-orange-100 border-orange-300' },
    'choco_2': { name: 'Chunk of Chocolate', description: 'Removes 1 hour of fatigue', icon: '🍫🍫', color: 'bg-orange-200 border-orange-400' },
    'choco_3': { name: 'Chocolate Bar', description: 'No fatigue for 1 minute', icon: '🍫🍫🍫', color: 'bg-purple-100 border-purple-300' },
};

export const DESK_COOLDOWN_MS = 1000 * 60 * 60; // 1 hour per desk
export const UK_SCHOOL_TIERS = [
  'Nursery', 'Reception', 'Year 1', 'Year 2', 'Year 3', 
  'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8',
  'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13', 'Year 13+', 'Academy Higher'
];
