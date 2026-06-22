interface NotificationApi {
  error: (config: {
    message: string;
    description: string;
    placement: 'topRight';
    duration: number;
  }) => void;
}

function stringifyMessage(message: unknown): string | null {
  if (Array.isArray(message)) {
    return message.join(', ');
  }

  return typeof message === 'string' && message.trim() ? message : null;
}

export function getApiErrorDescription(error: unknown): string {
  const responseMessage = stringifyMessage(
    (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message
  );
  const normalizedMessage = stringifyMessage((error as { message?: unknown })?.message);

  return responseMessage ?? normalizedMessage ?? 'Please try again.';
}

export function notifyApiError(notification: NotificationApi, error: unknown): void {
  notification.error({
    message: 'Something went wrong',
    description: getApiErrorDescription(error),
    placement: 'topRight',
    duration: 4
  });
}
