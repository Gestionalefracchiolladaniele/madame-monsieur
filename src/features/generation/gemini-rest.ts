/**
 * Shared helpers for talking to the Gemini REST API from both the analysis and
 * generation flows: a fetch wrapper with an abort timeout + automatic retry on
 * transient server errors (503/429/500/502/504), and a parser that turns the
 * API's raw JSON error into a short, human-friendly sentence.
 */

const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);

/** Pull a readable message out of a Gemini error body (which is JSON-ish). */
export function humanizeGeminiError(status: number, rawBody: string): string {
  let apiMessage = '';
  try {
    const parsed = JSON.parse(rawBody);
    apiMessage = parsed?.error?.message ?? '';
  } catch {
    apiMessage = rawBody;
  }

  switch (status) {
    case 503:
    case 500:
    case 502:
    case 504:
      return 'The AI is busy right now (high demand). Please try again in a moment.';
    case 429:
      return 'You’ve hit the request limit. Please wait a few seconds and try again.';
    case 400:
      return apiMessage
        ? `The photo couldn’t be processed: ${apiMessage.slice(0, 120)}`
        : 'The photo couldn’t be processed. Try a clearer, well-lit photo.';
    case 401:
    case 403:
      return 'The AI service rejected the request (API key or billing issue).';
    default:
      return apiMessage
        ? apiMessage.slice(0, 160)
        : `The AI service returned an error (${status}). Please try again.`;
  }
}

export interface GeminiFetchOptions {
  url: string;
  apiKey: string;
  body: unknown;
  /** Abort the request after this many ms (default 45s). */
  timeoutMs?: number;
  /** Total attempts including the first (default 3). */
  maxAttempts?: number;
  /** Label used in thrown error messages, e.g. "analysis" or "generation". */
  label?: string;
}

/**
 * POST JSON to a Gemini endpoint with an abort timeout and exponential-ish
 * backoff retry on transient failures. Returns the parsed JSON response.
 * Throws an Error with a humanized message on final failure.
 */
export async function geminiFetch(opts: GeminiFetchOptions): Promise<any> {
  const { url, apiKey, body, timeoutMs = 45_000, maxAttempts = 3, label = 'request' } = opts;

  if (!apiKey) {
    throw new Error('Missing Gemini API key. Check your .env configuration.');
  }

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        signal: controller.signal,
        body: JSON.stringify(body),
      });
    } catch (e: any) {
      clearTimeout(timer);
      lastError =
        e?.name === 'AbortError'
          ? new Error(`The ${label} timed out. Please check your connection and try again.`)
          : new Error(e?.message ?? `Network error during the ${label}.`);
      // Network/timeout errors are worth one more shot.
      if (attempt < maxAttempts) {
        await delay(backoffMs(attempt));
        continue;
      }
      throw lastError;
    }
    clearTimeout(timer);

    if (res.ok) {
      return res.json();
    }

    const rawBody = await res.text().catch(() => '');

    // Transient → back off and retry; otherwise fail fast.
    if (RETRY_STATUSES.has(res.status) && attempt < maxAttempts) {
      lastError = new Error(humanizeGeminiError(res.status, rawBody));
      await delay(backoffMs(attempt));
      continue;
    }

    throw new Error(humanizeGeminiError(res.status, rawBody));
  }

  throw lastError ?? new Error(`The ${label} failed. Please try again.`);
}

/** 1s, 2s, 4s … with a little jitter. */
function backoffMs(attempt: number): number {
  const base = 1000 * Math.pow(2, attempt - 1);
  return base + Math.floor(Math.random() * 400);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
