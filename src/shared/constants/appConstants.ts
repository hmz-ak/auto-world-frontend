export const DEFAULT_PAGE_SIZE = 20;

export const INVENTORY_CATEGORIES = ['RAW_MATERIAL', 'CONSUMABLE', 'HARDWARE', 'PAINT', 'OTHER'] as const;
export const INVENTORY_UNITS = ['KG', 'METER', 'PIECE', 'LITER', 'TON'] as const;
export const INVENTORY_STATUSES = ['AVAILABLE', 'LOW_STOCK', 'OUT_OF_STOCK'] as const;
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
