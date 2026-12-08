import { useEffect, useState } from 'react'
import Live from './components/Live'
import Timeline from './components/Timeline'
import ForecastTable from './components/ForecastTable'
import Progres from './components/Progres'
import { ambilRiwayatHarian, ambilPrediksi, DEVICE_ID } from './api'
import { TARIF, rp, kwh, hariIniWIB, tgl } from './util'

function Kpi({ label, nilai, unit, sub, tone }) {
  return (
    <div className={'kpi ' + (tone || '')}>
      <p className="label">{label}</p>
      <p className="kpi-val">{nilai}{unit && <small>{unit}</small>}</p>
      <p className="kpi-sub">{sub}</p>
    </div>
  )
}

export default function App() {
  const [riwayat, setRiwayat] = useState([])
  const [prediksi, setPrediksi] = useState([])
  const [galat, setGalat] = useState(null)
  const hariIni = hariIniWIB()

  useEffect(() => {
    // Polling 30 detik (Bab III.B.2). Hanya hari yang sudah selesai; hari tidak sah (konsumsi null) tidak dijumlahkan dan tidak dianggap nol
    let batal = false
    const muat = () => {
      ambilRiwayatHarian(60).then((d) => { if (!batal) { setRiwayat(d.filter((x) => x.tanggal !== hariIniWIB())); setGalat(null) } }).catch((e) => !batal && setGalat(e.message))
      ambilPrediksi().then((p) => !batal && setPrediksi(p)).catch((e) => !batal && setGalat(e.message))
    }
    const tick = () => document.visibilityState === 'visible' && muat()
    muat()
    const iv = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => { batal = true; clearInterval(iv); document.removeEventListener('visibilitychange', tick) }
  }, [])

  const sah = riwayat.filter((d) => d.sah === 1 && d.konsumsi_kwh != null)
  const total = sah.reduce((a, d) => a + Number(d.konsumsi_kwh), 0)
  const rata = sah.length ? total / sah.length : null
  const h1 = prediksi.find((p) => p.horizon === 1)
  const total15 = prediksi.reduce((a, p) => a + Number(p.prediksi_kwh), 0)
  const labelH1 = h1 ? (h1.tanggal_target === hariIni ? 'hari ini' : tgl(h1.tanggal_target, { weekday: 'long', day: 'numeric', month: 'short' })) : null

  return (
    <div className="shell">
      <header className="top">
        <div>
          <h1>Monitoring Energi Listrik Rumah Tangga</h1>
          <p className="muted">Perangkat {DEVICE_ID}, sensor PZEM-004T, data dikirim tiap 60 detik</p>
        </div>
      </header>

      {galat && <div className="alert">Sebagian data gagal dimuat: {galat}. Periksa koneksi backend lalu muat ulang halaman.</div>}

      <Live />

      <section className="kpis">
        <Kpi label="Konsumsi tercatat" nilai={sah.length ? kwh(total, 2) : '-'} unit={sah.length ? 'kWh' : ''} sub={sah.length ? `${rp(total * TARIF)} dari ${sah.length} hari sah` : 'Menunggu hari sah pertama'} />
        <Kpi label="Rata-rata harian" nilai={rata == null ? '-' : kwh(rata, 2)} unit={rata == null ? '' : 'kWh'} sub={rata == null ? 'Menunggu hari sah pertama' : `Sekitar ${rp(rata * TARIF)} per hari`} />
        <Kpi tone="amber" label="Prediksi H+1" nilai={h1 ? kwh(h1.prediksi_kwh, 2) : '-'} unit={h1 ? 'kWh' : ''} sub={h1 ? `Untuk ${labelH1}` : 'Butuh 7 hari sah berurutan'} />
        <Kpi tone="amber" label="Prediksi 15 hari" nilai={prediksi.length ? kwh(total15, 1) : '-'} unit={prediksi.length ? 'kWh' : ''} sub={prediksi.length ? `Sekitar ${rp(total15 * TARIF)}` : 'Belum dihitung'} />
      </section>

      <Progres riwayat={riwayat} hariIni={hariIni} />

      <div className="split">
        <Timeline riwayat={riwayat} prediksi={prediksi} hariIni={hariIni} />
        <ForecastTable prediksi={prediksi} hariIni={hariIni} />
      </div>

      <footer className="foot">
        WMA-7: tujuh konsumsi harian terakhir diberi bobot 7 (terbaru) sampai 1 (terlama), dibagi 28, lalu H+2 sampai H+15 dihitung rekursif. Hari sah: pembacaan akhir hari dan hari sebelumnya paling lama 5 menit sebelum pukul 24.00 WIB, dan register tidak menurun. Hari dengan konsumsi di atas 21,6 kWh (900 VA × 24 jam) tetap dihitung tetapi ditandai untuk diperiksa. Data dimuat ulang tiap 30 detik. Rentang hijau: tegangan 198 sampai 231 V (SPLN 1:1995), frekuensi 49,5 sampai 50,5 Hz (Aturan Jaringan), faktor daya minimal 0,85 (ambang biaya kVArh PLN). Ketiganya indikator tampilan, bukan kriteria validasi. Estimasi biaya memakai tarif R-1/TR 900 VA non-subsidi, belum termasuk pajak penerangan jalan dan komponen lain pada tagihan.
      </footer>
    </div>
  )
}
