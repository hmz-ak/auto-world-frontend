export const API = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me'
  },
  CLIENTS: {
    LIST: '/clients',
    DETAIL: (id: number) => `/clients/${id}`
  },
  INVENTORY: {
    LIST: '/inventory',
    DETAIL: (id: number) => `/inventory/${id}`,
    SUMMARY: '/inventory/summary'
  },
  WORKERS: {
    LIST: '/workers',
    DETAIL: (id: number) => `/workers/${id}`,
    ADVANCE: (id: number) => `/workers/${id}/advance`,
    ADVANCES: (id: number) => `/workers/${id}/advances`,
    SALARY_HISTORY: (id: number) => `/workers/${id}/salary-history`,
    SALARY_PREVIEW: '/workers/salary-preview',
    PROCESS_ALL: '/workers/process-saturday',
    PAY_ONE: (id: number) => `/workers/${id}/pay-salary`
  },
  PURCHASE_ORDERS: {
    LIST: '/purchase-orders',
    DETAIL: (id: number) => `/purchase-orders/${id}`,
    STATUS: (id: number) => `/purchase-orders/${id}/status`
  },
  RECEIPTS: {
    LIST: '/receipts',
    DETAIL: (id: number) => `/receipts/${id}`,
    PRINT: (id: number) => `/receipts/${id}/print`
  },
  AUDIT: {
    LIST: '/audit',
    DETAIL: (id: number) => `/audit/${id}`
  },
  MANUFACTURING: {
    LIST: '/manufacturing',
    DETAIL: (id: number) => `/manufacturing/${id}`,
    PROCESS_STEP: (id: number) => `/manufacturing/${id}/process-step`,
    PROCESS_SHEETS: (id: number) => `/manufacturing/${id}/process-sheets`,
    PROCESS_SHEET_DETAIL: (sheetId: number) => `/manufacturing/process-sheets/${sheetId}`,
    PROCESS_SHEET_STEP: (sheetId: number) => `/manufacturing/process-sheets/${sheetId}/process-step`
  },
  REVENUE: {
    LIST: '/revenue',
    DETAIL: (id: number) => `/revenue/${id}`,
    SUMMARY: '/revenue/summary'
  },
  EXPENSES: {
    LIST: '/expenses',
    DETAIL: (id: number) => `/expenses/${id}`,
    SUMMARY: '/expenses/summary'
  },
  REPORTS: {
    PROFIT: '/reports/profit',
    DASHBOARD_SUMMARY: '/reports/dashboard-summary',
    MONTHLY_SERIES: '/reports/monthly-series'
  }
} as const;
