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

/** Fetches a file that is only opened here, and not saved. */
export async function requestFile(path: string, name: string): Promise<File> {
  const response = await fetch(`/api${path}`).catch(() => {
    throw new RequestError(0, 'The server cannot be reached. Check your connection and try again.');
  });
  if (response.ok) return new File([await response.blob()], name, { type: 'application/pdf' });
  const answer = (await response.json().catch(() => null)) as { message?: unknown } | null;
  throw new RequestError(
    response.status,
    typeof answer?.message === 'string'
      ? answer.message
      : 'The server is not responding properly. Try again in a minute.'
  );
}
