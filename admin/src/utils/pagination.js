export function unpackPaginated(data, pageSize = 12) {
  const nested = data?.data && !Array.isArray(data.data) ? data.data : null
  const root = nested && (Array.isArray(nested.results) || Array.isArray(nested.data)) ? nested : data
  const items = Array.isArray(root)
    ? root
    : Array.isArray(root?.results)
      ? root.results
      : Array.isArray(root?.data)
        ? root.data
        : []

  const rawCount = root?.count ?? root?.total_count ?? root?.total ?? data?.count ?? data?.total_count ?? data?.total
  const count = Number.isFinite(Number(rawCount)) ? Number(rawCount) : items.length

  return {
    items,
    count,
    totalPages: Math.max(1, Math.ceil(count / pageSize)),
  }
}

export function listFrom(data) {
  return unpackPaginated(data, Number.MAX_SAFE_INTEGER).items
}
