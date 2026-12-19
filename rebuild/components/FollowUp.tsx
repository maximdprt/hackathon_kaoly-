'use client'
import {useState} from 'react'
import {Sparkles, Send, Check} from 'lucide-react'

export default function FollowUp({payload}: {payload: Record<string, unknown>}) {
  const [s, setS] = useState<'idle' | 'busy' | 'ready' | 'sent'>('idle')
  const [mail, setMail] = useState<{email: string; source: string} | null>(null)
  async function go() {
    setS('busy')
    const r = await fetch('/api/ia', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({kind: 'followup', ...payload})})
    setMail(await r.json()); setS('ready')
  }
  if (s === 'sent') return <span className="tag ok"><Check size={12}/>Relance envoyée</span>
  return <div className="stack">
    {s !== 'ready' && <button type="button" className="btn sm" onClick={go} disabled={s === 'busy'}>{s === 'busy' ? <span className="spin"/> : <Sparkles size={15} color="var(--brand)"/>}Préparer la relance</button>}
    {mail && <><div className="ai-box fade-in" style={{fontSize: 13}}>{mail.email}<div className="muted" style={{fontSize: 11, marginTop: 6}}>{mail.source}</div></div>
      <button type="button" className="btn sm primary" onClick={() => setS('sent')}><Send size={15}/>Envoyer</button></>}
  </div>
}
