export interface RuntimeModelCatalog {
  models: string[];
  defaultModel: string | null;
}

type CatalogStorage = Pick<Storage, 'getItem' | 'setItem'>;

function isModelCatalog(value: unknown): value is RuntimeModelCatalog {
  if (!value || typeof value !== 'object') return false;
  const catalog = value as RuntimeModelCatalog;
  return Array.isArray(catalog.models)
    && catalog.models.every(model => typeof model === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,63}$/.test(model))
    && new Set(catalog.models).size === catalog.models.length
    && (catalog.defaultModel === null || catalog.models.includes(catalog.defaultModel));
}

/** Storage can be unavailable in private browsing; the existing model list still works. */
export function readCachedModelCatalog(
  cacheKey: string,
  fallback: RuntimeModelCatalog,
  storage?: CatalogStorage,
): RuntimeModelCatalog {
  try {
    const cached: unknown = JSON.parse(storage?.getItem(cacheKey) || 'null');
    if (isModelCatalog(cached)) return cached;
  } catch {
    // Corrupt or unavailable storage must not block existing AI features.
  }
  return fallback;
}

/** Fetch once in the background; never put this promise before a chat request. */
export async function refreshModelCatalog(options: {
  url: string;
  headers: Record<string, string>;
  cacheKey: string;
  current: RuntimeModelCatalog;
  storage?: CatalogStorage;
  timeoutMs?: number;
}): Promise<RuntimeModelCatalog> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<null>(resolve => {
    timer = setTimeout(() => {
      resolve(null);
      controller.abort();
    }, options.timeoutMs ?? 2000);
  });
  const request = (async () => {
    try {
      const response = await fetch(options.url, {
        method: 'GET', headers: options.headers, signal: controller.signal,
      });
      if (!response.ok) return null;
      const catalog: unknown = await response.json();
      return isModelCatalog(catalog) ? catalog : null;
    } catch {
      return null;
    }
  })();
  try {
    const catalog = await Promise.race([request, deadline]);
    if (!catalog) return options.current;
    try {
      options.storage?.setItem(options.cacheKey, JSON.stringify(catalog));
    } catch {
      // A full or blocked cache does not invalidate a successful response.
    }
    return catalog;
  } finally {
    clearTimeout(timer!);
  }
}
