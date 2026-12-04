import { useEffect, useState } from 'react'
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
        <span>{g.ok[0]} sampai {g.ok[1]}{g.unit && ' ' + g.unit}</span>
        <span className={normal ? 'ok' : 'warn'}>{normal ? 'Normal' : 'Di luar rentang'}</span>
      </div>
    </div>
  )
}

function Status({ terakhir, error }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  if (error) return <span className="chip off"><i />Server tidak terjangkau</span>
  if (!terakhir) return <span className="chip"><i />Menunggu data</span>
  const detik = Math.max(0, Math.round((now - terakhir) / 1000))
  const hidup = detik < 180
  const teks = detik < 60 ? `${detik} detik lalu` : `${Math.floor(detik / 60)} menit lalu`
  return <span className={'chip ' + (hidup ? 'on' : 'off')}><i />{hidup ? 'ESP32 online' : 'ESP32 tidak mengirim'}, data {teks}</span>
}

export default function Live() {
  const [data, setData] = useState([]) // lama -> baru
  const [error, setError] = useState(null)

  useEffect(() => {
    let batal = false
    const muat = () => ambilPembacaan(60)
      .then((r) => { if (!batal) { setData([...r].reverse()); setError(null) } })
      .catch((e) => { if (!batal) setError(e.message) })
    const tick = () => document.visibilityState === 'visible' && muat()
    muat()
    const iv = setInterval(tick, REFRESH_MS)
    document.addEventListener('visibilitychange', tick)
    return () => { batal = true; clearInterval(iv); document.removeEventListener('visibilitychange', tick) }
  }, [])

  const now = data[data.length - 1]
  const seri = data.map((d) => ({ t: jam(waktuUTC(d.recorded_at)), w: Number(d.daya_aktif) }))
  const rata = seri.length ? seri.reduce((a, d) => a + d.w, 0) / seri.length : 0
  const puncak = seri.length ? Math.max(...seri.map((d) => d.w)) : 0

  return (
    <section className="hero">
      <div className="hero-main">
        <div className="hero-head">
          <p className="label">Daya aktif saat ini</p>
          <Status terakhir={now && waktuUTC(now.recorded_at).getTime()} error={error} />
        </div>
        <p className="big">{now ? Number(now.daya_aktif).toFixed(1) : '-'}<small>W</small></p>
        <p className="hero-sub">
          {now ? `Rata-rata ${rata.toFixed(1)} W dan puncak ${puncak.toFixed(1)} W dalam ${seri.length} pembacaan terakhir` : (error || 'Belum ada pembacaan masuk')}
        </p>
        <div className="live-chart">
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
      <div className="hero-side">
        {now && GAUGE.map((g) => <Gauge key={g.k} g={g} nilai={Number(now[g.k])} />)}
        {now && (
          <div className="pair">
            <div><span>Arus</span><b>{Number(now.arus).toFixed(3)}<small>A</small></b></div>
            <div><span>Register kWh meter</span><b>{Number(now.energi).toFixed(3)}<small>kWh</small></b></div>
          </div>
        )}
      </div>
    </section>
  )
}
