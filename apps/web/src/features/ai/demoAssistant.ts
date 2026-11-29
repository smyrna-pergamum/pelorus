/**
 * Deterministic stand-in for the AI Investigation Engine (DESIGN §9) so the
 * workspace can be explored without a model. Answers only cite evidence ids
 * from the selected context and say so when the context is insufficient —
 * the same contract the real, tool-restricted assistant must honour.
 */

export interface Answer {
  readonly text: { readonly en: string; readonly tr: string }
  readonly cites: readonly string[]
  readonly confidence: number
}

interface Intent {
  readonly match: RegExp
  readonly needs: readonly string[]
  readonly answer: Answer
}

const INTENTS: readonly Intent[] = [
  {
    match: /summar|özet/i,
    needs: ['EVD-008491'],
    answer: {
      text: {
        en: 'An RDP session by CORP\\j.doe (14:29) launched encoded PowerShell from explorer.exe (14:32), which opened LSASS with 0x1010, wrote C:\\Users\\Public\\d.tmp and began a 60-second TLS beacon to 185.220.101.4. A service (UpdSvcHost → update_service.exe) and a scheduled task provide persistence. The audit log had been cleared at 14:15.',
        tr: 'CORP\\j.doe RDP oturumu (14:29), explorer.exe üzerinden kodlanmış PowerShell başlattı (14:32); süreç LSASS\'a 0x1010 ile erişti, C:\\Users\\Public\\d.tmp dosyasını yazdı ve 185.220.101.4 adresine 60 saniyelik TLS beacon başlattı. Kalıcılık bir servis (UpdSvcHost → update_service.exe) ve zamanlanmış görevle sağlanıyor. Denetim kaydı 14:15\'te temizlenmişti.',
      },
      cites: ['EVD-008491', 'EVD-008490', 'EVD-008489'],
      confidence: 0.86,
    },
  },
  {
    match: /ioc|indicator|gösterge/i,
    needs: ['EVD-008490'],
    answer: {
      text: {
        en: 'Indicators: IPv4 185.220.101.4:443 and 91.219.236.12:8443 (outbound C2), SHA-256 92da0c…a11 (update_service.exe, unsigned, matched tenant TI feed), file C:\\Users\\Public\\d.tmp, service UpdSvcHost, task \\Microsoft\\Windows\\UpdCheck.',
        tr: 'Göstergeler: IPv4 185.220.101.4:443 ve 91.219.236.12:8443 (dışa C2), SHA-256 92da0c…a11 (update_service.exe, imzasız, tenant TI kaynağıyla eşleşti), dosya C:\\Users\\Public\\d.tmp, servis UpdSvcHost, görev \\Microsoft\\Windows\\UpdCheck.',
      },
      cites: ['EVD-008490', 'EVD-008489', 'EVD-008491'],
      confidence: 0.92,
    },
  },
  {
    match: /mitre|att&?ck|technique|teknik/i,
    needs: ['EVD-008491'],
    answer: {
      text: {
        en: 'Observed: T1059.001 PowerShell (confirmed, 4104/4688), T1003.001 LSASS memory (suspected — handle access seen, dump content not yet verified), T1543.003 Windows service (confirmed, 7045), T1053.005 scheduled task (confirmed, 4698), T1070.001 clear event logs (confirmed, 1102), T1071.001 web protocols C2 (suspected).',
        tr: 'Gözlenen: T1059.001 PowerShell (doğrulandı, 4104/4688), T1003.001 LSASS belleği (şüpheli — handle erişimi var, döküm içeriği henüz doğrulanmadı), T1543.003 Windows servisi (doğrulandı, 7045), T1053.005 zamanlanmış görev (doğrulandı, 4698), T1070.001 olay günlüğü temizleme (doğrulandı, 1102), T1071.001 web protokolleri C2 (şüpheli).',
      },
      cites: ['EVD-008491', 'EVD-008492'],
      confidence: 0.81,
    },
  },
  {
    match: /lateral|yanal|spread|yayıl/i,
    needs: ['EVD-008491'],
    answer: {
      text: {
        en: 'Possible lateral movement: 14 failed logons for CORP\\administrator on WS-FIN-022 originating from WIN-DC-01 at 14:41. No successful logon follows in the collected logs. Recommend collecting Security.evtx from WS-FIN-022 (requires approval).',
        tr: 'Olası yanal hareket: 14:41\'de WIN-DC-01 kaynaklı, WS-FIN-022 üzerinde CORP\\administrator için 14 başarısız oturum açma. Toplanan loglarda ardından başarılı oturum yok. WS-FIN-022\'den Security.evtx toplanması önerilir (onay gerekir).',
      },
      cites: ['EVD-008491'],
      confidence: 0.64,
    },
  },
]

const FALLBACK: Answer = {
  text: {
    en: 'I can only answer from the selected evidence. Try: "summarize the incident", "list IOCs", "map to MITRE ATT&CK" or "any lateral movement?".',
    tr: 'Yalnızca seçili delillerden yanıt verebilirim. Deneyin: "olayı özetle", "IOC listesi", "MITRE ATT&CK eşlemesi" veya "yanal hareket var mı?".',
  },
  cites: [],
  confidence: 0,
}

export function answer(question: string, context: ReadonlySet<string>): Answer {
  const intent = INTENTS.find((i) => i.match.test(question))
  if (!intent) return FALLBACK
  const missing = intent.needs.filter((id) => !context.has(id))
  if (missing.length > 0) {
    return {
      text: {
        en: `Insufficient context: this needs ${missing.join(', ')}, which is not selected. I will not guess.`,
        tr: `Bağlam yetersiz: bu soru için ${missing.join(', ')} gerekiyor ve seçili değil. Tahmin yürütmeyeceğim.`,
      },
      cites: [],
      confidence: 0,
    }
  }
  return { ...intent.answer, cites: intent.answer.cites.filter((c) => context.has(c)) }
}
