import {
  INVENTORY_SUB_CATEGORY_LABELS,
  RAW_MATERIAL_SIZE_LABELS
} from '../constants/appConstants';
import { InventoryItem } from '../types/domain';
import { formatEnumLabel } from './formatters';

type InventoryLabelSource = Pick<
  InventoryItem,
  'category' | 'displayName' | 'subCategory' | 'rawMaterialSize' | 'rawMaterialGrade'
>;

export function getInventoryItemLabel(item: InventoryLabelSource): string {
  if (item.displayName) {
    return item.displayName;
  }

  const typeLabel = item.subCategory
    ? INVENTORY_SUB_CATEGORY_LABELS[item.subCategory] ?? formatEnumLabel(item.subCategory)
    : formatEnumLabel(item.category);

  if (item.category === 'RAW_MATERIAL') {
    const sizeLabel = item.rawMaterialSize ? RAW_MATERIAL_SIZE_LABELS[item.rawMaterialSize] ?? item.rawMaterialSize : null;
    return [item.rawMaterialGrade, typeLabel, sizeLabel].filter(Boolean).join(' ');
  }

  return typeLabel;
}
