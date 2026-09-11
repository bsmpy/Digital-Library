// The API returns either a plain array, a DRF page ({results, count}) or a
// wrapper ({data}). These helpers keep every page free of that branching.

export function listFrom(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  if (Array.isArray(data?.data)) return data.data
  return []
}

export function pageFrom(data, pageSize = 20) {
  const items = listFrom(data)
  const rawCount = data?.count ?? data?.total ?? items.length
  const count = Number.isFinite(Number(rawCount)) ? Number(rawCount) : items.length
  return {
    results: items,
    count,
    totalPages: Math.max(1, Math.ceil(count / (pageSize || 1))),
  }
}

export function objectFrom(data) {
  if (!data || typeof data !== 'object') return {}
  if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) return data.data
  return data
}
