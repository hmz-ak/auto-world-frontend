import { useEffect, useRef } from 'react';
import { notifyApiError } from '../utils/apiErrors';

interface NotificationApi {
  error: (config: {
    message: string;
    description: string;
    placement: 'topRight';
    duration: number;
  }) => void;
}

interface QueryErrorState {
  isError: boolean;
  error: unknown;
  errorUpdatedAt: number;
}

export function useQueryErrorNotifications(
  notification: NotificationApi,
  queries: QueryErrorState[]
): void {
  const notifiedErrors = useRef<Set<number>>(new Set());

  useEffect(() => {
    queries.forEach((query) => {
      if (!query.isError || !query.errorUpdatedAt || notifiedErrors.current.has(query.errorUpdatedAt)) {
        return;
      }

      notifiedErrors.current.add(query.errorUpdatedAt);
      notifyApiError(notification, query.error);
    });
  }, [notification, queries]);
}
