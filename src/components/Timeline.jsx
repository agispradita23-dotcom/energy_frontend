import { useState } from 'react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts'
import { tgl, kwh, geserHari } from '../util'

const AX = { fill: '#8d9ab0', fontSize: 11 }

// Jumlah hari sah berurutan yang berakhir kemarin (syarat WMA-7)
export function hitungKesiapan(riwayat, hariIni) {
  let n = 0, harap = geserHari(hariIni, -1)
  for (let i = riwayat.length - 1; i >= 0; i--) {
    const d = riwayat[i]
    if (d.tanggal !== harap || d.sah !== 1 || d.konsumsi_kwh == null) break
    n++; harap = geserHari(harap, -1)
  }
  return n
}

export default function Timeline({ riwayat, prediksi, hariIni }) {
  const [rentang, setRentang] = useState(30)
  const siap = hitungKesiapan(riwayat, hariIni)
  const hist = riwayat.slice(-rentang)
  const rows = hist.map((d) => ({
    t: d.tanggal, aktual: d.sah === 1 && d.konsumsi_kwh != null ? Number(d.konsumsi_kwh) : null, anomali: d.anomali === 1, perlu: d.perlu_cek === 1,
  }))
  prediksi.forEach((p) => rows.push({ t: p.tanggal_target, prediksi: Number(p.prediksi_kwh), h: p.horizon }))
  const dasar = prediksi[0]?.tanggal_dasar
  const sambung = rows.find((r) => r.t === dasar && r.aktual != null) // sambungkan garis aktual ke prediksi
  if (sambung) sambung.prediksi = sambung.aktual
  const adaTitik = rows.some((r) => r.aktual != null || r.prediksi != null)
  const adaHariIni = rows.some((r) => r.t === hariIni)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Konsumsi harian dan prediksi 15 hari</h2>
          <p className="muted">Tosca adalah data aktual, jingga putus-putus adalah prediksi WMA-7, tepi merah menandai hari dengan konsumsi di atas 21,6 kWh (batas 900 VA x 24 jam, perlu dicek). Hari tidak sah dibiarkan kosong, bukan nol</p>
        </div>
        <div className="seg" role="group" aria-label="Rentang riwayat">
          {[14, 30, 60].map((n) => (
            <button key={n} className={rentang === n ? 'on' : ''} onClick={() => setRentang(n)}>{n} hari</button>
          ))}
        </div>
      </div>

      {!adaTitik ? (
        <div className="empty">
          <p className="empty-title">{hist.length ? 'Belum ada hari yang sah' : 'Belum ada data harian'}</p>
          <p>{hist.length
            ? `${hist.length} hari sudah terekam, tetapi belum memenuhi syarat sah. Hari pertama selalu belum sah karena belum ada pembacaan hari sebelumnya.`
            : 'Agregasi berjalan otomatis setiap dini hari (00.00 sampai 00.59 WIB) untuk hari kalender yang sudah selesai.'}</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={rows} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
            <CartesianGrid stroke="rgba(232,237,245,0.06)" vertical={false} />
            <XAxis dataKey="t" tick={AX} tickFormatter={(s) => tgl(s)} tickLine={false} axisLine={{ stroke: '#26334d' }} minTickGap={28} />
            <YAxis tick={AX} tickLine={false} axisLine={false} width={44} unit="" />
            <Tooltip
              cursor={{ stroke: '#3a4a69' }}
              contentStyle={{ background: '#121c30', border: '1px solid #26334d', borderRadius: 8, fontSize: 12 }}
              labelFormatter={(s) => tgl(s, { weekday: 'long', day: 'numeric', month: 'long' })}
              formatter={(v, n) => [`${kwh(v, 3)} kWh`, n === 'aktual' ? 'Aktual' : 'Prediksi']} labelStyle={{ color: '#8d9ab0' }} />
            {adaHariIni && <ReferenceLine x={hariIni} stroke="#8d9ab0" strokeDasharray="2 4" label={{ value: 'Hari ini', fill: '#8d9ab0', fontSize: 11, position: 'insideTopLeft' }} />}
            <Line dataKey="aktual" stroke="#35d6c0" strokeWidth={2.2} isAnimationActive={false}
              dot={(p) => { const r = p.payload; return r.aktual == null ? null : <circle key={p.index} cx={p.cx} cy={p.cy} r={r.anomali ? 5 : 3.5} fill={r.anomali ? '#f2645a' : '#35d6c0'} stroke={r.perlu ? '#f2645a' : 'none'} strokeWidth={2} /> }} />
            <Line dataKey="prediksi" stroke="#f6ad3c" strokeWidth={2.2} strokeDasharray="6 5" isAnimationActive={false} dot={{ r: 3, fill: '#f6ad3c', strokeWidth: 0 }} />
          </LineChart>
        </ResponsiveContainer>
      )}

      {prediksi.length === 0 && (
        <div className="ready">
          <div className="ready-cells" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < siap ? 'fill' : ''} />)}
          </div>
          <p><b>{siap} dari 7</b> hari sah berurutan terkumpul. Prediksi pertama muncul setelah tujuh hari sah berturut-turut yang berakhir kemarin.</p>
        </div>
      )}
    </section>
  )
}
