export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

/** Calls the server. Failures always carry a message that can be shown as it is. */
export async function request<T = void>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  signal?: AbortSignal
): Promise<T> {
  let response: Response;
  const isFile = body instanceof Blob;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'content-type': isFile ? body.type : 'application/json' },
      body: body === undefined || isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(0, 'The server cannot be reached. Check your connection and try again.');
  }
  const text = await response.text().catch(() => {
    throw new RequestError(0, 'The connection was lost. Check it and try again.');
  });
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not from our server, for example an error page from a proxy. Handled below.
  }
  if (response.ok) return data as T;
  const message = (data as { message?: unknown } | null)?.message;
  throw new RequestError(
    response.status,
    typeof message === 'string' ? message : 'The server is not responding properly. Try again in a minute.'
  );
}
