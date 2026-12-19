'use client'
import {CornerDownLeft,FileText,LoaderCircle,Refrigerator,Search,Users,Wrench} from 'lucide-react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useCallback,useEffect,useId,useMemo,useRef,useState} from 'react'

// Recherche globale Brévane OS. Se monte une seule fois (Shell) ; s'ouvre avec Ctrl+K / Cmd+K
// ou via window.dispatchEvent(new Event('open-command-palette')).

type Kind='client'|'invoice'|'equipment'|'intervention'
type Result={kind:Kind,id:string,label:string,sub:string,site:string,href:string}
type Status='idle'|'loading'|'done'|'error'

const GROUPS:{kind:Kind,title:string,Icon:typeof Users}[]=[
  {kind:'client',title:'Clients',Icon:Users},
  {kind:'invoice',title:'Factures',Icon:FileText},
  {kind:'equipment',title:'Machines',Icon:Refrigerator},
  {kind:'intervention',title:'Interventions',Icon:Wrench},
]
const MIN=2, DEBOUNCE=150

// Les pages client et machine gardent le filtre d'agence courant ; les pages source n'en ont pas besoin.
function withSite(r:Result){
  if(r.kind!=='client'&&r.kind!=='equipment')return r.href
  const site=new URLSearchParams(window.location.search).get('site')
  return site?r.href+'?site='+encodeURIComponent(site):r.href
}

export default function CommandPalette(){
  const router=useRouter()
  const id=useId()
  const [open,setOpen]=useState(false)
  const [query,setQuery]=useState('')
  const [results,setResults]=useState<Result[]>([])
  const [status,setStatus]=useState<Status>('idle')
  const [active,setActive]=useState(0)
  const input=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  const returnFocus=useRef<HTMLElement|null>(null)

  const close=useCallback(()=>setOpen(false),[])

  // Raccourci clavier global + événement d'ouverture.
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();setOpen(o=>!o)}
    }
    const onOpen=()=>setOpen(true)
    window.addEventListener('keydown',onKey)
    window.addEventListener('open-command-palette',onOpen)
    return ()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('open-command-palette',onOpen)}
  },[])

  // Focus : on mémorise l'élément d'origine, on focalise le champ, on rend le focus à la fermeture.
  useEffect(()=>{
    if(!open)return
    returnFocus.current=document.activeElement as HTMLElement|null
    const overflow=document.body.style.overflow
    document.body.style.overflow='hidden'
    input.current?.focus()
    input.current?.select()
    return ()=>{document.body.style.overflow=overflow;returnFocus.current?.focus?.()}
  },[open])

  // Recherche avec debounce 150 ms ; la requête précédente est annulée.
  useEffect(()=>{
    if(!open)return
    const q=query.trim()
    if(q.length<MIN){setResults([]);setStatus('idle');return}
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      setStatus('loading')
      try{
        const params=new URLSearchParams({q})
        const site=new URLSearchParams(window.location.search).get('site')
        if(site)params.set('site',site)
        const res=await fetch('/api/search?'+params,{signal:controller.signal})
        const body=await res.json() as {results?:Result[]}
        if(!res.ok)throw new Error()
        setResults(body.results??[]);setActive(0);setStatus('done')
      }catch(e){
        if((e as Error).name!=='AbortError'){setResults([]);setStatus('error')}
      }
    },DEBOUNCE)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[query,open])

  // Ordre d'affichage = ordre de navigation clavier.
  const ordered=useMemo(()=>GROUPS.flatMap(g=>results.filter(r=>r.kind===g.kind)),[results])
  const optionId=(i:number)=>`${id}-option-${i}`

  useEffect(()=>{
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({block:'nearest'})
  },[active])

  const go=(r:Result|undefined)=>{
    if(!r)return
    setOpen(false);setQuery('');setResults([]);setStatus('idle')
    router.push(withSite(r))
  }

  const onKeyDown=(e:React.KeyboardEvent)=>{
    const count=ordered.length
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='ArrowDown'&&count){e.preventDefault();setActive(i=>(i+1)%count)}
    else if(e.key==='ArrowUp'&&count){e.preventDefault();setActive(i=>(i-1+count)%count)}
    else if(e.key==='Home'&&count&&e.ctrlKey){e.preventDefault();setActive(0)}
    else if(e.key==='End'&&count&&e.ctrlKey){e.preventDefault();setActive(count-1)}
    else if(e.key==='Enter'){e.preventDefault();go(ordered[active])}
    else if(e.key==='Tab'){e.preventDefault()} // le focus reste dans la fenêtre
  }

  if(!open)return null

  const q=query.trim()
  const listbox=`${id}-listbox`
  const announce=status==='loading'?'Recherche en cours'
    :status==='error'?'Recherche indisponible'
    :status==='done'?(ordered.length?`${ordered.length} résultat${ordered.length>1?'s':''}`:'Aucun résultat'):''
  let index=-1

  return <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[8vh] sm:pt-[12vh]" onKeyDown={onKeyDown}>
    <div aria-hidden="true" onClick={close}
      className="absolute inset-0 bg-[rgb(20_24_31/0.32)] transition-opacity duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0"/>
    <div role="dialog" aria-modal="true" aria-label="Recherche globale"
      className="relative flex w-full max-w-[640px] max-h-[min(560px,80dvh)] flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-white shadow-[0_24px_64px_-16px_rgb(20_24_31/0.35),0_2px_6px_rgb(20_24_31/0.08)] origin-center transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0 starting:scale-[0.97] motion-reduce:transition-opacity motion-reduce:starting:scale-100">
      <div className="flex items-center gap-3 border-b border-[var(--line)] px-4">
        {status==='loading'
          ?<LoaderCircle size={19} aria-hidden="true" className="shrink-0 animate-spin text-[var(--muted)]! motion-reduce:animate-none"/>
          :<Search size={19} aria-hidden="true" className="shrink-0 text-[var(--muted)]!"/>}
        <input ref={input} value={query} onChange={e=>setQuery(e.target.value)}
          role="combobox" aria-expanded={ordered.length>0} aria-controls={listbox} aria-autocomplete="list"
          aria-activedescendant={ordered.length?optionId(active):undefined} aria-label="Rechercher un client, une facture, une machine ou une intervention"
          placeholder="Client, facture, machine, intervention…" autoComplete="off" spellCheck={false} enterKeyHint="go"
          className="h-14! min-h-0! flex-1 border-0! bg-transparent! px-0! py-0! text-base! outline-none! placeholder:text-[var(--muted)]"/>
        <kbd className="hidden shrink-0 rounded-md border border-[var(--line)] px-1.5 py-0.5 font-sans text-xs text-[var(--muted)] sm:block">Échap</kbd>
      </div>

      <div ref={list} id={listbox} role="listbox" aria-label="Résultats" className="flex-1 overflow-y-auto overscroll-contain p-2">
        {GROUPS.map(({kind,title,Icon})=>{
          const items=ordered.filter(r=>r.kind===kind)
          if(!items.length)return null
          const head=`${id}-group-${kind}`
          return <div key={kind} role="group" aria-labelledby={head} className="mb-1 last:mb-0">
            <div id={head} className="px-3 pb-1 pt-2 text-[13px] font-medium text-[var(--muted)]">{title}</div>
            {items.map(r=>{
              index++
              const i=index, selected=i===active
              return <Link key={r.kind+r.id} href={withSite(r)} id={optionId(i)} data-index={i} role="option" aria-selected={selected} tabIndex={-1}
                onMouseMove={()=>{if(!selected)setActive(i)}}
                onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;e.preventDefault();go(r)}}
                className={'group flex min-h-[52px] items-center gap-3 rounded-lg px-3 py-2 no-underline! text-[var(--ink)]! '+(selected?'bg-[var(--accent-soft)]':'')}>
                <span className={'grid size-8 shrink-0 place-items-center rounded-md '+(selected?'bg-white':'bg-[var(--bg)]')}>
                  <Icon size={16} aria-hidden="true" className={selected?'text-[var(--accent)]!':'text-[var(--muted)]!'}/>
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-medium leading-5">{r.label}</span>
                  <span className="truncate text-[13px] leading-5 text-[var(--muted)]">{r.sub}</span>
                </span>
                <CornerDownLeft size={15} aria-hidden="true" className={'shrink-0 text-[var(--accent)]! '+(selected?'opacity-100':'opacity-0')}/>
              </Link>
            })}
          </div>
        })}

        {ordered.length===0&&<div className="px-4 py-8 text-center">
          {q.length<MIN
            ?<><p className="text-[15px] font-medium">Rechercher dans Brévane OS</p>
              <p className="mx-auto mt-1 max-w-[420px] text-[13px] text-[var(--muted)]">Saisissez au moins deux caractères : nom de client, n° de facture (FA2025…), machine (EQ-…) ou bon d'intervention (INT-…).</p></>
            :status==='error'
              ?<><p className="text-[15px] font-medium">Recherche indisponible</p><p className="mt-1 text-[13px] text-[var(--muted)]">La base ne répond pas pour le moment. Réessayez dans un instant.</p></>
              :status==='done'
                ?<><p className="text-[15px] font-medium">Aucun résultat pour « {q} »</p><p className="mt-1 text-[13px] text-[var(--muted)]">Vérifiez l'orthographe, ou cherchez par numéro (facture, machine, intervention).</p></>
                :<p className="text-[13px] text-[var(--muted)]">Recherche en cours…</p>}
        </div>}
      </div>

      <div className="hidden items-center gap-4 border-t border-[var(--line)] bg-[var(--bg)] px-4 py-2 text-xs text-[var(--muted)] sm:flex">
        <span><kbd className="font-sans">↑</kbd> <kbd className="font-sans">↓</kbd> naviguer</span>
        <span><kbd className="font-sans">Entrée</kbd> ouvrir</span>
        <span><kbd className="font-sans">Échap</kbd> fermer</span>
        <span className="ml-auto">{/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'}</span>
      </div>
      <p aria-live="polite" className="sr-only">{announce}</p>
    </div>
  </div>
}
