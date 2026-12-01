import { act, fireEvent, screen, waitFor } from '@testing-library/react';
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

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const twoRowsPage = {
  data: [createExpense({ id: 1 }), createExpense({ id: 2, description: 'Water bill' })],
  meta: { ...pageMeta, total: 2, totalPages: 1 }
};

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

  it('should keep a spinner on every row whose delete is still in flight', async () => {
    const user = userEvent.setup();
    const firstDelete = deferred<{ deleted: true }>();
    const secondDelete = deferred<{ deleted: true }>();
    vi.mocked(expensesService.listExpenses).mockResolvedValue(twoRowsPage);
    vi.mocked(expensesService.deleteExpense).mockImplementation((id) =>
      id === 1 ? firstDelete.promise : secondDelete.promise
    );

    renderWithProviders(<ExpensesPage />);
    await screen.findByText('Water bill');
    const deleteButtons = () => screen.getAllByRole('button', { name: 'Delete expense' });
    // The newest popconfirm is rendered last; the closed one can linger in the DOM.
    const confirmLatestDelete = async () => {
      const confirmButtons = await screen.findAllByRole('button', { name: 'Yes, delete' });
      await user.click(confirmButtons[confirmButtons.length - 1]);
    };

    await user.click(deleteButtons()[0]);
    await confirmLatestDelete();
    await waitFor(() => expect(deleteButtons()[0]).toHaveClass('ant-btn-loading'));

    await user.click(deleteButtons()[1]);
    await confirmLatestDelete();

    await waitFor(() => {
      expect(deleteButtons()[0]).toHaveClass('ant-btn-loading');
      expect(deleteButtons()[1]).toHaveClass('ant-btn-loading');
    });

    await act(async () => firstDelete.resolve({ deleted: true }));

    await waitFor(() => expect(deleteButtons()[0]).not.toHaveClass('ant-btn-loading'));
    expect(deleteButtons()[1]).toHaveClass('ant-btn-loading');
  });

  it('should keep the error state with a loading Retry while retrying a failed first load', async () => {
    const user = userEvent.setup();
    const retry = deferred<{ data: Expense[]; meta: typeof pageMeta }>();
    vi.mocked(expensesService.listExpenses)
      .mockRejectedValueOnce({ message: 'Network Error' })
      .mockReturnValueOnce(retry.promise);

    renderWithProviders(<ExpensesPage />);
    await user.click(await screen.findByRole('button', { name: /retry/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).toHaveClass('ant-btn-loading'));
    expect(screen.getByText("Couldn't load expenses.")).toBeInTheDocument();
    expect(screen.queryByText('No expenses found for the selected date range.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(expensesService.listExpenses).toHaveBeenCalledTimes(2);

    await act(async () => retry.reject({ message: 'Network Error' }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).not.toHaveClass('ant-btn-loading'));
    expect(screen.getByText("Couldn't load expenses.")).toBeInTheDocument();
    expect(screen.queryByText('No expenses found for the selected date range.')).not.toBeInTheDocument();
  });

  it('should show a loading Retry when a refresh of cached expenses fails and is retried', async () => {
    const user = userEvent.setup();
    vi.mocked(expensesService.listExpenses)
      .mockResolvedValueOnce({ data: [], meta: pageMeta })
      .mockRejectedValueOnce({ message: 'Network Error' })
      .mockReturnValueOnce(new Promise(() => undefined));

    const { queryClient } = renderWithProviders(<ExpensesPage />);
    await screen.findByText('No expenses found for the selected date range.');

    await act(() => queryClient.refetchQueries({ queryKey: ['expenses'] }));
    await user.click(await screen.findByRole('button', { name: /retry/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).toHaveClass('ant-btn-loading'));
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(expensesService.listExpenses).toHaveBeenCalledTimes(3);
  });

  it('should keep the summary warning with a loading Retry while retrying a failed first load', async () => {
    const user = userEvent.setup();
    const retry = deferred<{ totalExpenses: number; byCategory: Array<{ category: string; total: number }> }>();
    vi.mocked(expensesService.listExpenses).mockResolvedValue({ data: [], meta: pageMeta });
    vi.mocked(expensesService.getExpensesSummary)
      .mockRejectedValueOnce({ message: 'Network Error' })
      .mockReturnValueOnce(retry.promise);

    renderWithProviders(<ExpensesPage />);
    await user.click(await screen.findByRole('button', { name: /retry/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).toHaveClass('ant-btn-loading'));
    expect(screen.getByText("Couldn't load the expense total.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(expensesService.getExpensesSummary).toHaveBeenCalledTimes(2);

    await act(async () => retry.reject({ message: 'Network Error' }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).not.toHaveClass('ant-btn-loading'));
    expect(screen.getByText("Couldn't load the expense total.")).toBeInTheDocument();
  });

  it('should show a loading summary Retry when a refresh of the cached total fails and is retried', async () => {
    const user = userEvent.setup();
    vi.mocked(expensesService.listExpenses).mockResolvedValue({ data: [], meta: pageMeta });
    vi.mocked(expensesService.getExpensesSummary)
      .mockResolvedValueOnce({ totalExpenses: 12000, byCategory: [] })
      .mockRejectedValueOnce({ message: 'Network Error' })
      .mockReturnValueOnce(new Promise(() => undefined));

    const { queryClient } = renderWithProviders(<ExpensesPage />);
    await screen.findByText(/Total Expenses/);

    await act(() => queryClient.refetchQueries({ queryKey: ['expenses-summary'] }));
    await user.click(await screen.findByRole('button', { name: /retry/i }));

    await waitFor(() => expect(screen.getByRole('button', { name: /retry/i })).toHaveClass('ant-btn-loading'));
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(expensesService.getExpensesSummary).toHaveBeenCalledTimes(3);
  });
});
