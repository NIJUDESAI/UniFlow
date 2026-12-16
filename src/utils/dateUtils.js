/**
 * Extracts a validated YYYY-MM-DD string from a dueDate value, or '' if missing/invalid.
 * Preserves the UTC calendar date to avoid timezone off-by-one-day shifts.
 */
export function extractIsoDate(dueDate) {
  if (!dueDate) return ''
  if (typeof dueDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dueDate)) {
    const iso = dueDate.slice(0, 10)
    const check = new Date(`${iso}T00:00:00Z`)
    if (!isNaN(check.getTime()) && check.toISOString().slice(0, 10) === iso) {
      return iso
    }
    return ''
  }
  const parsed = new Date(dueDate)
  if (isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

/**
 * Returns a Date object formatted as a local YYYY-MM-DD calendar date string.
 * Defaults to today's local calendar date.
 */
export function getLocalIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Formats a stored dueDate safely in UTC without timezone off-by-one-day shifts.
 * Returns fallback ("No due date") when missing or invalid.
 */
export function formatDueDate(dueDate, { includeYear = true, fallback = 'No due date' } = {}) {
  const isoDate = extractIsoDate(dueDate)
  if (!isoDate) return fallback
  const [year, month, day] = isoDate.split('-').map(Number)
  const utcDate = new Date(Date.UTC(year, month - 1, day))
  const formatOptions = {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }
  if (includeYear) {
    formatOptions.year = 'numeric'
  }
  return utcDate.toLocaleDateString('en-US', formatOptions)
}

/**
 * Formats the backend-generated createdAt timestamp into a readable local date.
 * Returns "Not available" for legacy tasks missing createdAt.
 */
export function formatCreatedDate(createdAt) {
  if (!createdAt) return 'Not available'
  const parsed = new Date(createdAt)
  if (isNaN(parsed.getTime())) return 'Not available'
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

