import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InventoryItem } from '../../shared/types/domain';
import { renderWithProviders } from '../../test/render';
import InventoryPage from './pages/InventoryPage';
import * as inventoryService from './services/inventoryService';

vi.mock('./services/inventoryService', () => ({
  createInventoryItem: vi.fn(),
  deleteInventoryItem: vi.fn(),
  getInventorySummary: vi.fn(),
  listInventory: vi.fn(),
  updateInventoryItem: vi.fn()
}));

const pageMeta = { page: 1, limit: 20, total: 0, totalPages: 0 };

function createInventoryItem(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: 1,
    displayName: 'SUP9 Spring steel flat bar / patti 50 x 6',
    category: 'RAW_MATERIAL',
    unit: 'KG',
    subCategory: 'SPRING_STEEL_FLAT_BAR',
    rawMaterialSize: '50_X_6',
    rawMaterialGrade: 'SUP9',
    totalQuantity: 100,
    availableQuantity: 75,
    consumedQuantity: 25,
    purchasePricePerUnit: 500,
    status: 'AVAILABLE',
    notes: null,
    ...overrides
  };
}

function mockSummary() {
  vi.mocked(inventoryService.getInventorySummary).mockResolvedValue({
    totalItems: 3,
    totalInventoryValue: 37500,
    remainingMaterialValue: 37500,
    consumedMaterialValue: 12500,
    lowStockCount: 1,
    outOfStockCount: 1
  });
}

describe('InventoryPage', () => {
  beforeEach(() => {
    vi.mocked(inventoryService.listInventory).mockReset();
    vi.mocked(inventoryService.getInventorySummary).mockReset();
    mockSummary();
  });

  it('should show a loading spinner while data is being fetched', () => {
    vi.mocked(inventoryService.listInventory).mockReturnValue(new Promise(() => undefined));
    vi.mocked(inventoryService.getInventorySummary).mockReturnValue(new Promise(() => undefined));

    const { container } = renderWithProviders(<InventoryPage />);

    expect(container.querySelector('.ant-spin-spinning')).toBeInTheDocument();
  });

  it('should render table rows when inventory data is returned', async () => {
    vi.mocked(inventoryService.listInventory).mockResolvedValue({
      data: [createInventoryItem()],
      meta: { ...pageMeta, total: 1, totalPages: 1 }
    });

    renderWithProviders(<InventoryPage />);

    expect(await screen.findByText('Spring steel flat bar / patti')).toBeInTheDocument();
    expect(screen.getByText('Raw Material')).toBeInTheDocument();
  });

  it('should show an empty state when inventory list is empty', async () => {
    vi.mocked(inventoryService.listInventory).mockResolvedValue({ data: [], meta: pageMeta });

    renderWithProviders(<InventoryPage />);

    expect(
      await screen.findByText('No inventory items found. Add your first item to get started.')
    ).toBeInTheDocument();
  });

  it('should open Add Item modal when Add Item button is clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(inventoryService.listInventory).mockResolvedValue({ data: [], meta: pageMeta });
    renderWithProviders(<InventoryPage />);

    await user.click(screen.getByRole('button', { name: /add item/i }));

    expect(await screen.findByRole('dialog')).toHaveTextContent('Add Item');
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
  });

  it('should render the correct status badge colour for inventory statuses', async () => {
    vi.mocked(inventoryService.listInventory).mockResolvedValue({
      data: [
        createInventoryItem({ id: 1, status: 'AVAILABLE' }),
        createInventoryItem({ id: 2, status: 'LOW_STOCK' }),
        createInventoryItem({ id: 3, status: 'OUT_OF_STOCK' })
      ],
      meta: { ...pageMeta, total: 3, totalPages: 1 }
    });

    const { container } = renderWithProviders(<InventoryPage />);

    expect(await screen.findByText('Available')).toBeInTheDocument();
    expect(screen.getByText('Low Stock')).toBeInTheDocument();
    expect(screen.getByText('Out Of Stock')).toBeInTheDocument();

    await waitFor(() => {
      const dots = Array.from(container.querySelectorAll<HTMLElement>('.ant-badge-status-dot'));
      expect(dots[0]).toHaveClass('ant-badge-color-green');
      expect(dots[1]).toHaveClass('ant-badge-color-orange');
      expect(dots[2]).toHaveClass('ant-badge-color-red');
    });
  });
});
