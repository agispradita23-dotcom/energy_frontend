import { tgl, kwh, rp, TARIF } from '../util'

export default function ForecastTable({ prediksi, hariIni }) {
  const ada = prediksi.length > 0
  if (!ada) {
    return (
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Rincian prediksi H+1 sampai H+15</h2>
            <p className="muted">Tabel terisi otomatis setelah prediksi pertama dihitung</p>
          </div>
        </div>
        <div className="empty"><p>Setiap baris akan memuat tanggal, nilai kWh, dan estimasi biaya untuk 15 hari ke depan.</p></div>
      </section>
    )
  }
  const baris = prediksi.map((p) => ({ h: p.horizon, t: p.tanggal_target, v: Number(p.prediksi_kwh) }))
  const maks = Math.max(...baris.map((b) => b.v ?? 0), 0.0001)
  const total = baris.reduce((a, b) => a + (b.v ?? 0), 0)

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Rincian prediksi H+1 sampai H+15</h2>
          <p className="muted">{ada ? `Hari asal (H) ${tgl(prediksi[0].tanggal_dasar, { day: 'numeric', month: 'long' })}, tarif R-1/TR 900 VA non-subsidi ${rp(TARIF)} per kWh` : 'Tanggal di bawah adalah perkiraan, prediksi belum dihitung'}</p>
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
