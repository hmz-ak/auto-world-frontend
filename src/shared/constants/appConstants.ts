export const DEFAULT_PAGE_SIZE = 20;

export const INVENTORY_CATEGORIES = ['RAW_MATERIAL', 'CONSUMABLE', 'HARDWARE', 'PAINT', 'OTHER'] as const;
export const INVENTORY_UNITS = ['KG', 'METER', 'PIECE', 'LITER', 'TON'] as const;
export const INVENTORY_STATUSES = ['AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK'] as const;
export const RAW_MATERIAL_SIZES = ['50_X_6', '50_X_8', '50_X_9', '60_X_8'] as const;
export const RAW_MATERIAL_SIZE_LABELS: Record<string, string> = {
  '50_X_6': '50 × 6',
  '50_X_8': '50 × 8',
  '50_X_9': '50 × 9',
  '60_X_8': '60 × 8'
};

export const KAMANI_TYPES_BY_CLIENT: Record<string, Array<{ kamaniType: string; weightKg: number }>> = {
  'New Asia': [
    { kamaniType: '4L', weightKg: 7.3 },
    { kamaniType: '5L', weightKg: 8.5 },
    { kamaniType: '7L', weightKg: 11.3 },
    { kamaniType: 'KPK 5L', weightKg: 8.3 },
    { kamaniType: 'Loader 5L', weightKg: 14.2 },
    { kamaniType: 'Loader 6L', weightKg: 16 },
    { kamaniType: 'Loader 7L', weightKg: 17 }
  ],
  'Pak Star': [
    { kamaniType: '4L', weightKg: 6.8 },
    { kamaniType: '5L', weightKg: 8.3 },
    { kamaniType: '6L', weightKg: 9.4 },
    { kamaniType: '7L', weightKg: 13.3 },
    { kamaniType: '8L Loader', weightKg: 14.2 }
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
