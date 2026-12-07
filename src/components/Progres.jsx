import { hitungKesiapan } from './Timeline'
import { MULAI_DATA, tgl, geserHari } from '../util'

const TOTAL = 45, WARMUP = 30

// Hari ke-n pada periode analisis = jumlah hari sah berurutan sejak MULAI_DATA yang berakhir kemarin.
// Satu hari tidak sah mengulang hitungan dari awal (Bab III.E).
export default function Progres({ riwayat, hariIni }) {
  const n = Math.min(hitungKesiapan(riwayat.filter((d) => d.tanggal >= MULAI_DATA), hariIni), TOTAL)
  const awal = n ? geserHari(hariIni, -n) : (hariIni > MULAI_DATA ? hariIni : MULAI_DATA)
  const fase = n === 0 ? 'Belum dimulai' : n <= WARMUP ? 'Periode riwayat (warm-up)' : n < TOTAL ? 'Periode target evaluasi' : 'Data lengkap, siap backtesting'
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Progres pengumpulan data penelitian</h2>
          <p className="muted">
            {hariIni < MULAI_DATA ? `Pengumpulan data utama dimulai ${tgl(MULAI_DATA, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${fase}, selesai paling cepat ${tgl(geserHari(awal, TOTAL - 1), { day: 'numeric', month: 'long', year: 'numeric' })}`}
          </p>
        </div>
        <p className="prog-n"><b>{n}</b> dari {TOTAL} hari sah berurutan</p>
      </div>
      <div className="prog-cells" aria-hidden="true">
        {Array.from({ length: TOTAL }, (_, i) => <i key={i} className={(i < WARMUP ? 'w' : 't') + (i < n ? ' fill' : '')} />)}
      </div>
      <p className="muted prog-legend">Hari 1 sampai 30 adalah periode riwayat, hari 31 sampai 45 adalah periode target. Satu hari tidak sah mengulang hitungan dari hari sah berikutnya.</p>
    </section>
  )
}
