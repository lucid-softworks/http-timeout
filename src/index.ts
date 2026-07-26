export class HttpTimeoutError extends Error {
  override readonly name = "HttpTimeoutError";

  constructor(readonly timeout: number) {
    super(`HTTP request timed out after ${timeout} milliseconds`);
  }
}

export type HttpTimeoutOptions = Readonly<{
  fetch?: typeof fetch;
  signal?: AbortSignal;
}>;

/** Fetches with a deadline while preserving a caller-provided abort signal. */
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  timeout: number,
  init: RequestInit = {},
  options: HttpTimeoutOptions = {},
): Promise<Response> {
  if (!Number.isFinite(timeout) || timeout < 0) {
    throw new RangeError("timeout must be finite and non-negative");
  }
  const controller = new AbortController();
  const signals = [
    controller.signal,
    ...(init.signal === undefined || init.signal === null ? [] : [init.signal]),
    ...(options.signal === undefined ? [] : [options.signal]),
  ];
  const signal =
    signals.length === 1 ? controller.signal : AbortSignal.any(signals);
  const timer = setTimeout(
    () => controller.abort(new HttpTimeoutError(timeout)),
    timeout,
  );
  try {
    return await (options.fetch ?? fetch)(input, { ...init, signal });
  } finally {
    clearTimeout(timer);
  }
}
