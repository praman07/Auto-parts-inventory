// In-memory cache for API GET requests with TTL and request deduplication
interface CacheEntry {
    data: any
    timestamp: number
}

const cacheMap = new Map<string, CacheEntry>()
const inFlightMap = new Map<string, Promise<any>>()

const DEFAULT_CACHE_TTL_MS = 30000 // 30 seconds

export function clearApiCache(urlPrefix?: string) {
    if (!urlPrefix) {
        cacheMap.clear()
        return
    }
    for (const key of cacheMap.keys()) {
        if (key.startsWith(urlPrefix)) {
            cacheMap.delete(key)
        }
    }
}

export async function fetchWithRetry(
    url: string,
    options: RequestInit = {},
    retries = 3,
    backoff = 1000,
    ttlMs: number = DEFAULT_CACHE_TTL_MS
) {
    const isGet = !options.method || options.method.toUpperCase() === "GET"
    const cacheKey = `${options.method || "GET"}:${url}`

    if (isGet && ttlMs > 0) {
        const cached = cacheMap.get(cacheKey)
        if (cached && Date.now() - cached.timestamp < ttlMs) {
            return cached.data
        }
        if (inFlightMap.has(cacheKey)) {
            return inFlightMap.get(cacheKey)
        }
    }

    const fetchPromise = (async () => {
        for (let i = 0; i < retries; i++) {
            try {
                const response = await fetch(url, options)
                if (!response.ok) {
                    if (response.status >= 500) {
                        throw new Error(`Server Error: ${response.status}`)
                    }
                    const errData = await response.json().catch(() => null)
                    throw new Error(errData?.error || `HTTP Error: ${response.status}`)
                }
                const resData = await response.json()
                if (isGet && ttlMs > 0) {
                    cacheMap.set(cacheKey, { data: resData, timestamp: Date.now() })
                }
                return resData
            } catch (error: any) {
                console.warn(
                    `[API Client] Fetch failed for ${url}. Attempt ${i + 1} of ${retries}. Error:`,
                    error.message
                )
                if (i === retries - 1) throw error
                await new Promise((res) => setTimeout(res, backoff * Math.pow(2, i)))
            }
        }
    })()

    if (isGet && ttlMs > 0) {
        inFlightMap.set(cacheKey, fetchPromise)
        fetchPromise.finally(() => {
            inFlightMap.delete(cacheKey)
        })
    }

    return fetchPromise
}
