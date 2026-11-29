import { COMPLIANCE, REPORTS } from '../../demo/data'
import { useI18n } from '../../i18n'
import { Gauge, Sparkline } from '../../ui/charts'
import { Icon } from '../../ui/Icon'
import { Card, DemoBadge, Meter, Pill } from '../../ui/primitives'

export function ReportsLight() {
  const { l } = useI18n()
  const posture = Math.round(COMPLIANCE.reduce((s, c) => s + c.score, 0) / COMPLIANCE.length)

  return (
    <div className="lt">
      <div className="lt-kpis">
        {[
          { label: l('Incidents this month', 'Bu ay olaylar'), value: '18', trend: [9, 12, 10, 14, 13, 16, 18], note: l('+3 vs October', 'Ekim\'e göre +3') },
          { label: l('Mean time to respond', 'Ortalama müdahale süresi'), value: '38 min', trend: [61, 55, 52, 47, 44, 40, 38], note: l('−18% month over month', 'aylık −%18') },
          { label: l('Evidence integrity', 'Delil bütünlüğü'), value: '99.9%', trend: [99, 99, 100, 99, 100, 100, 100], note: l('8,483 / 8,492 verified', '8.483 / 8.492 doğrulandı') },
          { label: l('Reports published', 'Yayımlanan raporlar'), value: '82', trend: [60, 64, 68, 71, 75, 79, 82], note: l('4 drafts in review', '4 taslak incelemede') },
        ].map((k) => (
          <div key={k.label} className="lt-kpi">
            <span className="muted">{k.label}</span>
            <b>{k.value}</b>
            <small className="muted">{k.note}</small>
            <Sparkline values={k.trend} height={30} />
          </div>
        ))}
      </div>

      <div className="lt-grid">
        <Card
          title={l('Report library', 'Rapor kütüphanesi')}
          meta={l('Executive, technical, forensic and custody reports', 'Yönetici, teknik, adli ve gözetim zinciri raporları')}
          actions={
            <>
              <DemoBadge label="demo" />
              <button className="ghost" disabled title={l('Reporting engine — roadmap', 'Raporlama motoru — yol haritası')}>
                <Icon name="plus" size={14} /> {l('Generate', 'Oluştur')}
              </button>
            </>
          }
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{l('Report', 'Rapor')}</th>
                  <th>{l('Type', 'Tür')}</th>
                  <th>{l('Case', 'Vaka')}</th>
                  <th>{l('Date', 'Tarih')}</th>
                  <th>{l('Status', 'Durum')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {REPORTS.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <b>{r.title}</b>
                      <div className="mono muted small">{r.id}</div>
                    </td>
                    <td>{r.kind}</td>
                    <td className="mono">{r.caseRef}</td>
                    <td className="nowrap">{r.date}</td>
                    <td>
                      <Pill tone={r.status === 'approved' ? 'ok' : r.status === 'review' ? 'medium' : 'neutral'}>{r.status}</Pill>
                    </td>
                    <td>
                      <button className="ghost icon-btn" disabled aria-label={l('Download PDF', 'PDF indir')}>
                        <Icon name="download" size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title={l('Compliance posture', 'Uyum durumu')} meta={l('Evidence coverage, not certification', 'Kanıt kapsamı — sertifikasyon değildir')}>
          <div className="posture">
            <Gauge value={posture} label={l('Posture', 'Durum')} />
            <span className="muted small">{l('Average across frameworks', 'Çerçevelerin ortalaması')}</span>
          </div>
          {COMPLIANCE.map((c) => (
            <div key={c.id} className="comp-row">
              <div className="comp-label">
                <span>{c.name}</span>
                <b>{c.score}%</b>
              </div>
              <Meter value={c.score} tone={c.score >= 85 ? 'ok' : c.score >= 70 ? 'medium' : 'high'} label={c.name} />
            </div>
          ))}
        </Card>

        <Card title={l('Management summary', 'Yönetim özeti')} meta="PEL-2026-0142">
          <ul className="summary">
            <li>
              <Icon name="alert" size={16} />
              {l('Domain controller WIN-DC-01 compromised via RDP session; credential theft suspected.', 'WIN-DC-01 etki alanı denetleyicisi RDP oturumu üzerinden ele geçirildi; kimlik bilgisi hırsızlığından şüpheleniliyor.')}
            </li>
            <li>
              <Icon name="shield" size={16} />
              {l('Containment in progress; isolation awaiting four-eyes approval.', 'Sınırlama sürüyor; izolasyon dört göz onayını bekliyor.')}
            </li>
            <li>
              <Icon name="lock" size={16} />
              {l('All 6 evidence items signed; chain of custody complete for 5.', '6 delilin tamamı imzalı; 5\'inin gözetim zinciri tam.')}
            </li>
            <li>
              <Icon name="clock" size={16} />
              {l('NIS2 early warning due within 24 h of detection (14:32 UTC).', 'NIS2 erken uyarısı tespitten (14:32 UTC) itibaren 24 saat içinde verilmeli.')}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
