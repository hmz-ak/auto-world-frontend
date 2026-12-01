import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Expense } from '../../shared/types/domain';
import { renderWithProviders } from '../../test/render';
import ExpensesPage from './pages/ExpensesPage';
import * as expensesService from './services/expensesService';

vi.mock('./services/expensesService', () => ({
  createExpense: vi.fn(),
  deleteExpense: vi.fn(),
  getExpensesSummary: vi.fn(),
  listExpenses: vi.fn(),
  updateExpense: vi.fn()
}));

const pageMeta = { page: 1, limit: 20, total: 0, totalPages: 0 };

function createExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: 1,
    category: 'UTILITIES',
    subCategory: null,
    description: 'Electricity bill',
    amount: 12000,
    expenseDate: '2026-12-01',
    notes: null,
    ...overrides
  };
}

function mockSummary() {
  vi.mocked(expensesService.getExpensesSummary).mockResolvedValue({
    totalExpenses: 12000,
    byCategory: [{ category: 'UTILITIES', total: 12000 }]
  });
}

describe('ExpensesPage', () => {
  beforeEach(() => {
    vi.mocked(expensesService.listExpenses).mockReset();
    vi.mocked(expensesService.getExpensesSummary).mockReset();
    vi.mocked(expensesService.deleteExpense).mockReset();
    mockSummary();
  });

  it('should show an error state with Retry instead of the empty message when loading expenses fails', async () => {
    const user = userEvent.setup();
    vi.mocked(expensesService.listExpenses)
      .mockRejectedValueOnce({ message: 'Network Error' })
      .mockResolvedValueOnce({ data: [createExpense()], meta: { ...pageMeta, total: 1, totalPages: 1 } });

    renderWithProviders(<ExpensesPage />);

    expect(await screen.findByText("Couldn't load expenses.")).toBeInTheDocument();
    expect(screen.queryByText('No expenses found for the selected date range.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Electricity bill')).toBeInTheDocument();
    expect(expensesService.listExpenses).toHaveBeenCalledTimes(2);
  });

  it('should show the empty message when there are no expenses', async () => {
    vi.mocked(expensesService.listExpenses).mockResolvedValue({ data: [], meta: pageMeta });

    renderWithProviders(<ExpensesPage />);

    expect(await screen.findByText('No expenses found for the selected date range.')).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load expenses.")).not.toBeInTheDocument();
  });

  it('should show a skeleton instead of a total while the summary is loading', () => {
    vi.mocked(expensesService.listExpenses).mockResolvedValue({ data: [], meta: pageMeta });
    vi.mocked(expensesService.getExpensesSummary).mockReturnValue(new Promise(() => undefined));

    const { container } = renderWithProviders(<ExpensesPage />);

    expect(container.querySelector('.ant-skeleton')).toBeInTheDocument();
    expect(screen.queryByText(/Total Expenses/)).not.toBeInTheDocument();
  });

  it('should show a warning instead of a total when the summary fails', async () => {
    vi.mocked(expensesService.listExpenses).mockResolvedValue({ data: [], meta: pageMeta });
    vi.mocked(expensesService.getExpensesSummary).mockRejectedValue({ message: 'Network Error' });

    renderWithProviders(<ExpensesPage />);

    expect(await screen.findByText("Couldn't load the expense total.")).toBeInTheDocument();
    expect(screen.queryByText(/Total Expenses/)).not.toBeInTheDocument();
  });

  it('should show a loading spinner only on the row being deleted', async () => {
    const user = userEvent.setup();
    vi.mocked(expensesService.listExpenses).mockResolvedValue({
      data: [createExpense({ id: 1 }), createExpense({ id: 2, description: 'Water bill' })],
      meta: { ...pageMeta, total: 2, totalPages: 1 }
    });
    vi.mocked(expensesService.deleteExpense).mockReturnValue(new Promise(() => undefined));

    renderWithProviders(<ExpensesPage />);
    await screen.findByText('Water bill');

    await user.click(screen.getAllByRole('button', { name: 'Delete expense' })[0]);
    await user.click(await screen.findByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => {
      const [first, second] = screen.getAllByRole('button', { name: 'Delete expense' });
      expect(first).toHaveClass('ant-btn-loading');
      expect(second).not.toHaveClass('ant-btn-loading');
    });
    expect(vi.mocked(expensesService.deleteExpense).mock.calls[0][0]).toBe(1);
  });
});
