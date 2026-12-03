import { useEffect, useState } from 'react'
import LiveReadings from './components/LiveReadings'
import DailyHistoryChart from './components/DailyHistoryChart'
import PredictionChart from './components/PredictionChart'
import { ambilRiwayatHarian, ambilPrediksi } from './api'

// Tarif asumsi per kWh (bukan klaim penghematan tagihan). Sumber tarif dicantumkan di laporan.
const TARIF_PER_KWH = Number(import.meta.env.VITE_TARIF_PER_KWH) || 1352

export default function App() {
  const [riwayatData, setRiwayatData] = useState([])
  const [prediksiData, setPrediksiData] = useState([])

  // State untuk metrik ringkasan dashboard
  const [totalKwh, setTotalKwh] = useState(0)
  const [estimasiBiaya, setEstimasiBiaya] = useState(0)
  const [rataRataKwh, setRataRataKwh] = useState(0)
  const [prediksiBesok, setPrediksiBesok] = useState(null)

  useEffect(() => {
    // Riwayat harian: backend mengembalikan hari TERBARU (urut lama ke baru).
    // Nilai konsumsi bernilai null untuk hari tidak sah. Hari itu tidak ikut dijumlahkan
    // dan tidak pernah dianggap nol.
    ambilRiwayatHarian(60)
      .then((data) => {
        if (data && Array.isArray(data)) {
          // Tanggal hari ini menurut WIB (bukan UTC), format YYYY-MM-DD
          const hariIni = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())

          // Hanya hari yang sudah selesai
          const dataSelesai = data.filter((item) => item.tanggal !== hariIni)
          setRiwayatData(dataSelesai)

          // Ringkasan dihitung hanya dari hari sah
          const hariSah = dataSelesai.filter((item) => item.sah === 1 && item.konsumsi_kwh != null)
          const total = hariSah.reduce((sum, item) => sum + Number(item.konsumsi_kwh), 0)
          setTotalKwh(total)

          // Estimasi biaya memakai tarif asumsi (ubah lewat VITE_TARIF_PER_KWH)
          setEstimasiBiaya(total * TARIF_PER_KWH)

          setRataRataKwh(hariSah.length > 0 ? total / hariSah.length : 0)
        }
      })
      .catch((err) => console.error('Gagal memuat riwayat untuk dashboard:', err))

    // Prediksi: ambil nilai H+1 dari batch terbaru
    ambilPrediksi()
      .then((data) => {
        if (data && Array.isArray(data)) {
          setPrediksiData(data)
          const besok = data.find((item) => item.horizon === 1)
          const nilai = besok ? Number(besok.prediksi_kwh) : NaN
          setPrediksiBesok(Number.isFinite(nilai) ? nilai : null)
        }
      })
      .catch((err) => console.error('Gagal memuat prediksi untuk dashboard:', err))
  }, [])

  return (
    <div className="container">
      <header className="header">
        <h1 className="header-title">Energy Monitor</h1>
        <p className="header-subtitle">esp32-01</p>
      </header>

      {/* Tambahan Komponen: Baris Kartu Informasi Ringkasan KPI Dashboard */}
      <div className="dashboard-summary-grid">
        <div className="summary-card">
          <p className="card-label">Total Konsumsi Energi</p>
          <p className="card-value">
            {totalKwh.toFixed(4)} <span className="card-unit">kWh</span>
          </p>
        </div>

        <div className="summary-card">
          <p className="card-label">Estimasi Biaya (asumsi tarif)</p>
          <p className="card-value">
            Rp {estimasiBiaya.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
          </p>
        </div>

        <div className="summary-card">
          <p className="card-label">Rata-rata Konsumsi</p>
          <p className="card-value">
            {rataRataKwh.toFixed(4)} <span className="card-unit">kWh/hari</span>
          </p>
        </div>

        <div className="summary-card highlight">
          <p className="card-label">Prediksi Besok (H+1)</p>
          <p className="card-value">
            {prediksiBesok == null ? '-' : prediksiBesok.toFixed(4)} <span className="card-unit">kWh</span>
          </p>
        </div>
      </div>

      {/* Grid Monitor Sensor Utama */}
      <LiveReadings />

      {/* Grid Dua Visualisasi Grafik */}
      <div className="charts-grid">
        <DailyHistoryChart data={riwayatData} />
        <PredictionChart data={prediksiData} />
      </div>
    </div>
  )
}
