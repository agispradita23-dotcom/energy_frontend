import { useCallback, useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { ambilPembacaan } from '../api'
import { waktuUTC, jam } from '../util'

const REFRESH_MS = 30000 // ESP32 mengirim tiap 60 detik
const GAUGE = [
  { k: 'tegangan', label: 'Tegangan', unit: 'V', min: 180, max: 250, ok: [198, 231], d: 1 },
  { k: 'frekuensi', label: 'Frekuensi', unit: 'Hz', min: 48, max: 52, ok: [49.5, 50.5], d: 1 },
  { k: 'power_factor', label: 'Faktor daya', unit: '', min: 0.5, max: 1, ok: [0.85, 1], d: 3 },
]

function Gauge({ g, nilai }) {
  const pos = (v) => `${Math.min(100, Math.max(0, ((v - g.min) / (g.max - g.min)) * 100))}%`
  const normal = nilai >= g.ok[0] && nilai <= g.ok[1]
  return (
    <div className="gauge">
      <div className="gauge-top">
        <span>{g.label}</span>
        <b>{nilai.toFixed(g.d)}<small>{g.unit}</small></b>
      </div>
      <div className="gauge-track">
        <i className="gauge-ok" style={{ left: pos(g.ok[0]), width: `calc(${pos(g.ok[1])} - ${pos(g.ok[0])})` }} />
        <i className={'gauge-dot ' + (normal ? '' : 'warn')} style={{ left: pos(nilai) }} />
      </div>
      <div className="gauge-foot">
        <span>{g.k === 'power_factor' ? `minimal ${g.ok[0]}` : `${g.ok[0]} sampai ${g.ok[1]}${g.unit ? ' ' + g.unit : ''}`}</span>
        <span className={normal ? 'ok' : 'warn'}>{g.k === 'power_factor' ? (normal ? 'Di atas ambang' : 'Di bawah ambang') : (normal ? 'Normal' : 'Di luar rentang')}</span>
      </div>
    </div>
  )
}

const umur = (d) => d < 60 ? `${d} detik lalu` : d < 3600 ? `${Math.floor(d / 60)} menit lalu` : d < 86400 ? `${Math.floor(d / 3600)} jam ${Math.floor((d % 3600) / 60)} menit lalu` : `${Math.floor(d / 86400)} hari lalu`

function Status({ terakhir, error }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  if (error) return <span className="chip off"><i />Server tidak terjangkau</span>
  if (!terakhir) return <span className="chip"><i />Menunggu data</span>
  const detik = Math.max(0, Math.round((now - terakhir) / 1000))
  const hidup = detik < 300
  const teks = umur(detik)
  return <span className={'chip ' + (hidup ? 'on' : 'off')}><i />{hidup ? 'ESP32 online' : 'ESP32 tidak mengirim'}, data {teks}</span>
}

export default function Live() {
  const [data, setData] = useState([]) // lama -> baru
  const [error, setError] = useState(null)
  const [, setN] = useState(0)
  useEffect(() => { const t = setInterval(() => setN((n) => n + 1), 10000); return () => clearInterval(t) }, [])

  // Mengembalikan stempel waktu pembacaan terbaru (ms), atau null
  const muat = useCallback(() => ambilPembacaan(60)
    .then((r) => { const d = [...r].reverse(); setData(d); setError(null); return d.length ? waktuUTC(d[d.length - 1].recorded_at).getTime() : null })
    .catch((e) => { setError(e.message); return null }), [])

  // Polling dasar 30 detik
  useEffect(() => {
    const tick = () => document.visibilityState === 'visible' && muat()
    muat()
    const iv = setInterval(tick, REFRESH_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', tick) }
  }, [muat])

  const now = data[data.length - 1]
  const basi = now && Date.now() - waktuUTC(now.recorded_at).getTime() > 300000

  // Ambil ulang saat pembacaan berikutnya diperkirakan tiba (61 detik setelah yang terakhir),
  // lalu ulangi tiap 4 detik sampai maksimal 8 kali bila belum masuk. Setelah itu polling dasar yang melanjutkan.
  const terakhir = now ? waktuUTC(now.recorded_at).getTime() : null
  useEffect(() => {
    if (!terakhir) return
    let batal = false, t
    const coba = (n) => (document.visibilityState === 'visible' ? muat() : Promise.resolve(null))
      .then((baru) => { if (!batal && baru === terakhir && n < 8) t = setTimeout(() => coba(n + 1), 4000) })
    t = setTimeout(() => coba(0), Math.max(500, terakhir + 61000 - Date.now()))
    return () => { batal = true; clearTimeout(t) }
  }, [terakhir, muat])
  const seri = data.map((d) => ({ t: jam(waktuUTC(d.recorded_at)), w: Number(d.daya_aktif) }))
  const rata = seri.length ? seri.reduce((a, d) => a + d.w, 0) / seri.length : 0
  const puncak = seri.length ? Math.max(...seri.map((d) => d.w)) : 0

  if (!now) {
    return (
      <section className="hero solo">
        <div className="hero-main">
          <div className="hero-head">
            <p className="label">Daya aktif saat ini</p>
            <Status terakhir={null} error={error} />
          </div>
          <div className="empty">
            <p className="empty-title">{error ? 'Tidak dapat memuat pembacaan' : 'Belum ada pembacaan masuk'}</p>
            <p>{error || 'Nyalakan ESP32 dan pastikan terhubung ke WiFi. Pembacaan pertama muncul dalam sekitar satu menit.'}</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="hero">
      <div className="hero-main">
        <div className="hero-head">
          <p className="label">{basi ? 'Pembacaan terakhir' : 'Daya aktif saat ini'}</p>
          <Status terakhir={waktuUTC(now.recorded_at).getTime()} error={error} />
        </div>
        <p className={'big' + (basi ? ' stale' : '')}>{Number(now.daya_aktif).toFixed(1)}<small>W</small></p>
        <p className="hero-sub">
          {basi
            ? 'Perangkat berhenti mengirim data, jadi nilai ini bukan kondisi saat ini.'
            : `Rata-rata ${rata.toFixed(1)} W dan puncak ${puncak.toFixed(1)} W dalam ${seri.length} pembacaan terakhir`}
        </p>
        <div className={'live-chart' + (basi ? ' stale' : '')}>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={seri} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
              <XAxis dataKey="t" tick={{ fill: '#8d9ab0', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={48} />
              <YAxis hide domain={[0, (m) => Math.ceil(m * 1.15) || 10]} />
              <Tooltip contentStyle={{ background: '#121c30', border: '1px solid #26334d', borderRadius: 8, fontSize: 12 }}
                formatter={(v) => [`${Number(v).toFixed(1)} W`, 'Daya']} labelStyle={{ color: '#8d9ab0' }} />
              <Area type="monotone" dataKey="w" stroke="#35d6c0" strokeWidth={2} fill="#35d6c0" fillOpacity={0.12} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className={'hero-side' + (basi ? ' stale' : '')}>
        {GAUGE.map((g) => <Gauge key={g.k} g={g} nilai={Number(now[g.k])} />)}
        <div className="pair">
          <div><span>Arus</span><b>{Number(now.arus).toFixed(3)}<small>A</small></b></div>
          <div><span>Energi (register PZEM)</span><b>{Number(now.energi).toFixed(3)}<small>kWh</small></b></div>
        </div>
      </div>
    </section>
  )
}
