import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@/lib/constants/settings'

export const PASSWORD_HINT = `Minimal ${PASSWORD_MIN_LENGTH} karakter, memuat huruf dan angka.`

export function getPasswordError(password: string, label = 'Kata sandi'): string | null {
  if (!password) return `${label} wajib diisi.`
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `${label} minimal ${PASSWORD_MIN_LENGTH} karakter.`
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `${label} maksimal ${PASSWORD_MAX_LENGTH} karakter.`
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return `${label} harus memuat huruf dan angka.`
  }
  return null
}
