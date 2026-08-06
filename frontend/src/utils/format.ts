export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}


export function formatRelativeTime(value: string): string {
  const timestamp = new Date(value).getTime()
  const differenceSeconds = Math.round((timestamp - Date.now()) / 1000)
  const absoluteSeconds = Math.abs(differenceSeconds)

  const formatter = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' })

  if (absoluteSeconds < 60) {
    return formatter.format(differenceSeconds, 'second')
  }

  const minutes = Math.round(differenceSeconds / 60)
  if (Math.abs(minutes) < 60) {
    return formatter.format(minutes, 'minute')
  }

  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) {
    return formatter.format(hours, 'hour')
  }

  const days = Math.round(hours / 24)
  if (Math.abs(days) < 30) {
    return formatter.format(days, 'day')
  }

  return formatDate(value)
}
