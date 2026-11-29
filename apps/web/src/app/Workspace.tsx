import type { Client } from '../api/client'
import { AiWorkspace } from '../features/ai/AiWorkspace'
import { CasesPage } from '../features/cases/CasesPage'
import { ForensicsWorkstation } from '../features/forensics/ForensicsWorkstation'
import { InvestigationGraph } from '../features/graph/InvestigationGraph'
import { ReportsLight } from '../features/reports/ReportsLight'
import { SocCommandCenter } from '../features/soc/SocCommandCenter'
import { TerminalAnalyst } from '../features/terminal/TerminalAnalyst'
import { TimelineInvestigation } from '../features/timeline/TimelineInvestigation'
import { useI18n } from '../i18n'
import { modeById, type StyleId } from './modes'

interface Props {
  readonly id: StyleId
  readonly client: Client
  readonly canWrite: boolean
  readonly canClose: boolean
  readonly demo: boolean
}

export function Workspace({ id, client, canWrite, canClose, demo }: Props) {
  const { lang } = useI18n()
  const mode = modeById(id)
  return (
    <div className={`workspace ws-${id}`}>
      <div className="ws-head">
        <div>
          <div className="eyebrow">{mode.style[lang]}</div>
          <h1>{mode.name[lang]}</h1>
          <p className="muted">{mode.blurb[lang]}</p>
        </div>
      </div>
      {id === 'soc' && <SocCommandCenter client={client} />}
      {id === 'cases' && <CasesPage client={client} canCreate={canWrite} canClose={canClose} demo={demo} />}
      {id === 'forensics' && <ForensicsWorkstation />}
      {id === 'terminal' && <TerminalAnalyst />}
      {id === 'timeline' && <TimelineInvestigation />}
      {id === 'graph' && <InvestigationGraph />}
      {id === 'ai' && <AiWorkspace />}
      {id === 'light' && <ReportsLight />}
    </div>
  )
}
