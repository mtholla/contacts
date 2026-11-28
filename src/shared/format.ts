/** Format digits as US phone: (555) 123-4567 */
export function formatPhone(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 10)

  if (digits.length === 0) return ''
  if (digits.length < 4) return `(${digits}`
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

export function phoneDigits(input: string): string {
  return input.replace(/\D/g, '').slice(0, 10)
}

/** Empty is allowed; otherwise must be a complete 10-digit US number. */
export function isValidPhone(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed) return true
  return phoneDigits(trimmed).length === 10
}

export function phoneError(input: string): string | null {
  if (isValidPhone(input)) return null
  return 'Phone must be a 10-digit US number: (555) 123-4567'
}

/** Format as 12345 or 12345-6789 while typing. */
export function formatZip(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 9)
  if (digits.length <= 5) return digits
  return `${digits.slice(0, 5)}-${digits.slice(5)}`
}

/** Empty is allowed; otherwise 5-digit or ZIP+4. */
export function isValidZip(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed) return true
  return /^\d{5}(-\d{4})?$/.test(trimmed)
}

export function zipError(input: string): string | null {
  if (isValidZip(input)) return null
  return 'Zip must be 5 digits or ZIP+4 (12345 or 12345-6789)'
}

/** Trim and lowercase email for consistent storage. */
export function formatEmail(input: string): string {
  return input.trim().toLowerCase()
}

/** Empty is allowed; otherwise a basic email shape. */
export function isValidEmail(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed) return true
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
}

export function emailError(input: string): string | null {
  if (isValidEmail(input)) return null
  return 'Enter a valid email address (name@example.com)'
}
