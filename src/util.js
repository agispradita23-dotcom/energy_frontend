export const WIB = 'Asia/Jakarta'
export const TARIF = Number(import.meta.env.VITE_TARIF_PER_KWH) || 1352
export const rp = (v) => 'Rp ' + Math.round(v).toLocaleString('id-ID')
export const kwh = (v, d = 2) => Number(v).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
// recorded_at dari backend adalah UTC tanpa tzinfo
export const waktuUTC = (s) => new Date(/Z|[+-]\d\d:?\d\d$/.test(s) ? s : s + 'Z')
export const jam = (d) => new Intl.DateTimeFormat('id-ID', { timeZone: WIB, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d)
export const hariIniWIB = () => new Intl.DateTimeFormat('en-CA', { timeZone: WIB }).format(new Date())
// 'YYYY-MM-DD' -> teks, tanpa efek zona waktu
export const tgl = (s, o = { day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }).format(new Date(s + 'T12:00:00Z'))
export const geserHari = (s, n) => new Date(new Date(s + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10)
export const MULAI_DATA = import.meta.env.VITE_TANGGAL_MULAI_DATA || '2026-12-10'
