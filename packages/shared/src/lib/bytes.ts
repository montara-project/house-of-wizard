/** Format a byte count for people, such as `1.5MB`. */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes'

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)

  return `${Number.parseFloat((bytes / 1024 ** exponent).toFixed(decimals))}${units[exponent]}`
}
