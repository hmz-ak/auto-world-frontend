export const DEFAULT_PAGE_SIZE = 20;

export const INVENTORY_CATEGORIES = ['RAW_MATERIAL', 'CONSUMABLE', 'HARDWARE', 'PAINT', 'OTHER'] as const;
export const INVENTORY_UNITS = ['KG', 'METER', 'PIECE', 'LITER', 'TON'] as const;
export const INVENTORY_STATUSES = ['AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK'] as const;
export const INVENTORY_SUB_CATEGORIES_BY_CATEGORY: Record<string, string[]> = {
  RAW_MATERIAL: ['SPRING_STEEL_FLAT_BAR'],
  CONSUMABLE: [
    'FURNACE_OIL',
    'QUENCHING_OIL',
    'GRINDING_CUTTING_WHEELS',
    'WELDING_RODS',
    'SHOT_PEENING_MEDIA'
  ],
  HARDWARE: ['CENTER_BOLTS', 'CLAMPS_CLIPS', 'BUSHES', 'EYE_PINS'],
  PAINT: ['PRIMER', 'BLACK_PAINT_COATING', 'THINNER'],
  OTHER: []
};
export const INVENTORY_SUB_CATEGORY_LABELS: Record<string, string> = {
  SPRING_STEEL_FLAT_BAR: 'Spring steel flat bar / patti',
  FURNACE_OIL: 'Furnace oil',
  QUENCHING_OIL: 'Quenching oil',
  GRINDING_CUTTING_WHEELS: 'Grinding/cutting wheels',
  WELDING_RODS: 'Welding rods',
  SHOT_PEENING_MEDIA: 'Shot peening media',
  CENTER_BOLTS: 'Center bolts',
  CLAMPS_CLIPS: 'Clamps / clips',
  BUSHES: 'Bushes',
  EYE_PINS: 'Eye pins',
  PRIMER: 'Primer',
  BLACK_PAINT_COATING: 'Black paint / coating',
  THINNER: 'Thinner'
};
export const RAW_MATERIAL_SIZES = ['50_X_6', '50_X_8', '50_X_9', '60_X_8'] as const;
export const RAW_MATERIAL_SIZE_LABELS: Record<string, string> = {
  '50_X_6': '50 × 6',
  '50_X_8': '50 × 8',
  '50_X_9': '50 × 9',
  '60_X_8': '60 × 8'
};
export const RAW_MATERIAL_GRADES = ['SUP9', 'EN45', '5160', '55SI7', '60SI7', '51CRV4'] as const;

export const KAMANI_TYPES_BY_CLIENT: Record<string, Array<{ kamaniType: string; weightKg: number }>> = {
  'New Asia': [
    { kamaniType: 'Spring Leaf 4L', weightKg: 7.3 },
    { kamaniType: 'Spring Leaf 5L', weightKg: 8.5 },
    { kamaniType: 'Spring Leaf 7L', weightKg: 11.3 },
    { kamaniType: 'Spring Leaf KPK 5L', weightKg: 8.3 },
    { kamaniType: 'Spring Leaf Loader 5L', weightKg: 14.2 },
    { kamaniType: 'Spring Leaf Loader 6L', weightKg: 16 },
    { kamaniType: 'Spring Leaf Loader 7L', weightKg: 17 }
  ],
  'Pak Star': [
    { kamaniType: 'Spring Leaf 4L', weightKg: 6.8 },
    { kamaniType: 'Spring Leaf 5L', weightKg: 8.3 },
    { kamaniType: 'Spring Leaf 6L', weightKg: 9.4 },
    { kamaniType: 'Spring Leaf 7L', weightKg: 13.3 },
    { kamaniType: 'Spring Leaf Loader 8L', weightKg: 14.2 }
  ]
};
export const ORDER_STATUSES = ['PENDING', 'IN_PRODUCTION', 'COMPLETED', 'CANCELLED'] as const;
export const EXPENSE_CATEGORIES = [
  'UTILITIES',
  'FUEL',
  'RAW_MATERIAL',
  'WAGES',
  'TRANSPORT',
  'MAINTENANCE',
  'RENT',
  'OTHER'
] as const;

export const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: 'green',
  LOW_STOCK: 'orange',
  OUT_OF_STOCK: 'red',
  PENDING: 'blue',
  IN_PRODUCTION: 'orange',
  COMPLETED: 'green',
  CANCELLED: 'red'
};
