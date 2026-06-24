import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test/render';
import WorkersPage from './pages/WorkersPage';
import * as workersService from './services/workersService';

vi.mock('./services/workersService', () => ({
  createWorker: vi.fn(),
  deactivateWorker: vi.fn(),
  getSalaryPreview: vi.fn(),
  listAdvances: vi.fn(),
  listSalaryHistory: vi.fn(),
  listWorkers: vi.fn(),
  processAllSalaries: vi.fn(),
  processWorkerSalary: vi.fn(),
  recordAdvance: vi.fn(),
  updateWorker: vi.fn()
}));

const pageMeta = { page: 1, limit: 20, total: 0, totalPages: 0 };

function mockWorkerQueries() {
  vi.mocked(workersService.listWorkers).mockResolvedValue({ data: [], meta: pageMeta });
  vi.mocked(workersService.getSalaryPreview).mockResolvedValue({
    paymentDate: '2026-06-27',
    weekNumber: 4,
    isTodaySaturday: false,
    workers: [],
    totalGross: 0,
    totalAdvanceToDeduct: 0,
    totalNet: 0
  });
}

function openSalaryTab() {
  renderWithProviders(<WorkersPage />);
  fireEvent.click(screen.getByRole('tab', { name: /process saturday payment/i }));
}

describe('WorkersPage Saturday payment logic', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(workersService.listWorkers).mockReset();
    vi.mocked(workersService.getSalaryPreview).mockReset();
    mockWorkerQueries();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should disable Process All Payments button when today is not Saturday', async () => {
    vi.setSystemTime(new Date(2026, 5, 22, 12));

    openSalaryTab();

    expect(screen.getByRole('button', { name: /process all payments/i })).toBeDisabled();
  });

  it('should enable Process All Payments button when today is Saturday', async () => {
    vi.setSystemTime(new Date(2026, 5, 20, 12));

    openSalaryTab();

    expect(screen.getByRole('button', { name: /process all payments/i })).toBeEnabled();
  });

  it('should show tooltip explaining salaries can only be processed on Saturdays when disabled', async () => {
    vi.setSystemTime(new Date(2026, 5, 22, 12));

    openSalaryTab();
    vi.useRealTimers();
    const button = screen.getByRole('button', { name: /process all payments/i });
    fireEvent.mouseEnter(button.parentElement ?? button);

    expect(await screen.findByText('Salary payments can only be processed on Saturdays')).toBeInTheDocument();
  });

  it('should display the correct next Saturday date in the UI', async () => {
    vi.setSystemTime(new Date(2026, 5, 22, 12));

    openSalaryTab();

    expect(screen.getByText('Next payment date: Saturday, 27 Jun 2026')).toBeInTheDocument();
  });
});
