import { tgl, kwh, rp, TARIF, geserHari } from '../util'

export default function ForecastTable({ prediksi, hariIni }) {
  const ada = prediksi.length > 0
  const baris = ada
    ? prediksi.map((p) => ({ h: p.horizon, t: p.tanggal_target, v: Number(p.prediksi_kwh) }))
    : Array.from({ length: 15 }, (_, i) => ({ h: i + 1, t: geserHari(hariIni, i), v: null }))
  const maks = Math.max(...baris.map((b) => b.v ?? 0), 0.0001)
  const total = baris.reduce((a, b) => a + (b.v ?? 0), 0)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Rincian prediksi H+1 sampai H+15</h2>
          <p className="muted">{ada ? `Titik asal ${tgl(prediksi[0].tanggal_dasar, { day: 'numeric', month: 'long' })}, tarif asumsi ${rp(TARIF)} per kWh` : 'Tanggal di bawah adalah perkiraan, prediksi belum dihitung'}</p>
        </div>
      </div>
      <div className="ftable">
        {baris.map((b) => (
          <div className={'frow' + (b.t === hariIni ? ' today' : '')} key={b.h}>
            <span className="fh">H+{b.h}</span>
            <span className="ft">{tgl(b.t, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <span className="fbar"><i style={{ width: b.v == null ? 0 : `${(b.v / maks) * 100}%` }} /></span>
            <span className="fv">{b.v == null ? '-' : kwh(b.v, 3)}<small>kWh</small></span>
            <span className="fc">{b.v == null ? '' : rp(b.v * TARIF)}</span>
          </div>
        ))}
      </div>
      {ada && (
        <div className="ftotal"><span>Total 15 hari</span><b>{kwh(total, 2)} kWh</b><b className="amber">{rp(total * TARIF)}</b></div>
      )}
    </section>
  )
}
