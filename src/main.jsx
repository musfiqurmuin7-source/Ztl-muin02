import React,{useEffect,useRef,useState,Suspense,lazy} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/inter'
import './style.css'
import Home from './Home'
import {seed,stamp,active} from './model'
import {write,alerts,state,record,destination} from './store'
import {Building2,Clock,ShieldCheck,Menu,ScanLine,Landmark,Mail,Scale,Coins,ChartColumn,ClipboardCheck,ClipboardList,Activity,BookOpen,Bell,ArrowRight,RotateCcw,Search,House,PanelLeft,Layers,Play,X} from 'lucide-react'
const modules=import.meta.glob(['./*.jsx','!./Home.jsx','!./main.jsx'])
const views=Object.fromEntries(Object.entries(modules).map(([p,m])=>[p.slice(2,-4),lazy(m)]))
const links=[
 ['/dashboard','Dashboard',Layers],['/properties','Properties',Building2],['/inspections','Inspections',ClipboardCheck],['/ai-detection','AI detection',ScanLine],['/violations','Violations',ClipboardList],['/notices','Notices',Mail],['/appeals','Appeals',Scale],['/fines','Fines',Coins],['/compliance','Compliance',ShieldCheck],['/reports','Reports',ChartColumn],['/audit','Activity log',Activity],['/settings/rules','Rules',BookOpen],['/resident','Resident portal',House],['/demo','Demo guide',Play],['/features','Features',Layers]]
const roles=[['Administrator','/dashboard',Landmark,'Confirm findings, send notices and review corrections.'],['Inspector','/inspections',ClipboardCheck,'Visit properties, analyze photos and document concerns.'],['Resident','/resident',House,'See what needs attention and share proof of a fix.']]
const brand=<a href="/" className="brand"><img src="/icon.svg" width="31" alt=""/>CivicGuard <b>AI</b></a>
function Demo({db,go}){
 const c=db.cases.find(x=>x.pid==='P001'&&!['Resolved','Closed','Rejected'].includes(x.status))
 return <><section className="story"><div><span className="badge">Guided walkthrough</span><h1>Resolve a violation<br/>in 90 seconds</h1><p>Follow a blocked sidewalk at 18 Willow Lane from the first inspection to Jordan Lee’s correction.</p><button onClick={()=>go(c?'/violations?id='+c.id+'&guide=1':'/inspections/new?pid=P001&guide=1')}>{c?'Resume case':'Start walkthrough'} <ArrowRight size={18}/></button></div><img src="/before.webp" alt="Waste blocking the sidewalk"/></section>
 <h2>Explore by role</h2><p className="muted">Skip the walkthrough and choose where to begin. Switch roles anytime in this browser.</p>
 <div className="grid">{roles.map(([role,url,Icon,desc])=><a className="panel rolecard" href={url} key={role}><Icon size={28}/><h2>{role}</h2><p>{desc}</p><strong>Enter as {role} <ArrowRight size={17}/></strong></a>)}</div>
 <p className="muted">Greenhaven Estates · Fictional records · Stored in this browser (IndexedDB) · Roles simulate access without authentication.</p></>
}
function App(){
 const [db,set]=useState(null),[url,nav]=useState(location.href),[fold,toggle]=useState(false),[mobile,drawer]=useState(false),[message,toast]=useState(''),[error,fail]=useState(''),[term,search]=useState(''),[tick,refresh]=useState(0)
 const lock=useRef(false),timer=useRef()
 const route=new URL(url),q=route.searchParams,path=({'/demo-user':'/resident','/demo-admin':'/dashboard','/admin':'/dashboard'}[route.pathname]||route.pathname.replace(/\/$/,'')||'/')
 function go(to,push=true){if(push)history.pushState({},'',to);nav(location.href);drawer(false);search('');window.scrollTo(0,0)}
 useEffect(()=>{if(path!=='/'&&path!=='/security')write(null,x=>x).then(set).catch(()=>fail('Enable browser storage and reload to open this demo.'))
 const back=()=>go(location.href,false);window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[])
 if(path==='/'||path==='/security')return <Home security={path==='/security'}/>
 if(!db)return <p style={{padding:40,fontFamily:'sans-serif'}}>{error||'Opening Greenhaven Estates…'}</p>
 const role=path==='/resident'||path==='/notifications'&&q.get('role')==='Resident'?'Resident':path.startsWith('/inspections')||path==='/ai-detection'||path==='/notifications'&&q.get('role')==='Inspector'?'Inspector':'Administrator'
 const c=db.cases.find(x=>x.id===q.get('id')),pid=c?.pid||q.get('pid')||'P001',actor=role==='Resident'?db.properties.find(x=>x.id===pid)?.resident:role==='Inspector'?db.inspectors[0]:'Taylor Brooks'
 const notes=alerts(db,role,pid),unread=notes.filter(e=>!db.read.includes(e.key))
 const notify=m=>{clearTimeout(timer.current);toast(m);timer.current=setTimeout(()=>toast(''),3000)}
 async function commit(action,id,mutate,reason='',next=''){
  if(lock.current)return false
  lock.current=true
  try{
   const updated=await write(db,d=>{
    const from=state(record(d,id));mutate(d)
    const item=record(d,id)
    if(action)d.events.unshift({id:crypto.randomUUID(),record:id,date:stamp(),actor:role==='Inspector'?(item?.inspector||actor):actor,role,action,reason,from,to:state(item)})
    return d
   })
   set(updated);if(action)notify(action);if(next)go(next);return true
  }catch(e){fail(e.message||'Save failed. Check browser storage.');return false}finally{lock.current=false}
 }
 async function reset(){if(confirm('Reset this browser’s demo? This removes your edits, drafts and evidence.')){try{set(await write(db,seed));go(path==='/features'?path:'/demo');notify('Sample workspace restored')}catch(e){fail(e.message)}}}
 const props={db,path,q,go,commit,reset,role}
 const page=path.slice(1).split('/')[0],View=views[({presentation:'Extras',architecture:'Extras',data:'Extras',pitchdeck:'Extras',dashboard:'Dashboard',reports:'Dashboard',compliance:'Dashboard',properties:'Registry',settings:'Registry',inspections:'Inspect','ai-detection':'Inspect',violations:'Cases',resident:'Cases',appeals:'Cases',notices:'Cases',fines:'Cases',features:'Features'})[page]]
 const plain=['demo','features','presentation','pitchdeck','architecture','data'].includes(page)
 const menu=links.filter(([u])=>role==='Resident'?['/resident','/demo','/features'].includes(u):role==='Inspector'?['/inspections','/ai-detection','/demo','/features'].includes(u):u!=='/resident')
 const title=links.find(([u])=>path.startsWith(u))?.[1]||'Notifications'
 const matches=[...db.properties,...db.cases].filter(x=>role!=='Resident'||x.pid===pid&&(x.fine||x.notices.length)).map(x=>{let p=x.address?x:db.properties.find(y=>y.id===x.pid);return [x.id+' · '+p.address+' · '+p.resident+' '+p.id,role==='Resident'?'/resident?id='+x.id:destination(db,x.id)]}).filter(([s])=>s.toLowerCase().includes(term.toLowerCase())).slice(0,10)
 const noticePage=page==='notifications'
 const read=items=>commit('',null,d=>{d.read=[...new Set([...d.read,...items.map(e=>e.key)])]})
 return <div className={'app '+(plain?'plain ':fold?'fold ':'')+(mobile?'expanded':'')} onKeyDown={e=>{if(e.key==='Escape'){drawer(false);search('')}}}>
 {!plain&&<>{mobile&&<div className="shade" onClick={()=>drawer(false)}/>}<aside className="rail">{brand}<button className="mobileClose secondary" onClick={()=>drawer(false)}>Close menu</button><small>GREENHAVEN ESTATES</small>{menu.map(([u,t,I])=><a key={u} className={path.startsWith(u)?'current':''} href={u==='/resident'?u+'?pid='+pid:u}><I size={18}/>{t}</a>)}<div style={{flex:1}}/><button className="secondary" onClick={reset}><RotateCcw size={15}/> Reset demo</button><p className="muted">Demo · Local IndexedDB</p></aside></>}
 <div className="workspace">
 <div className="bar">{plain?brand:<><button aria-label="Toggle menu" className="secondary" onClick={()=>innerWidth<=900?drawer(!mobile):toggle(!fold)}><Menu size={19}/></button><div className="find"><Search size={17}/><input type="search" value={term} placeholder="Find a case or property" aria-label="Search workspace" onChange={e=>search(e.target.value)}/>{term&&<div className="results">{matches.length?matches.map(([s,u])=><a key={s} href={u}>{s}</a>):'No matching records'}</div>}</div></>}
 <div style={{flex:1}}/>{plain?<><a href={page!=='features'?'/features':'/demo'}>{page!=='features'?'Features':'Demo'}</a><button className="secondary" onClick={reset}><RotateCcw size={15}/> Reset<span className="wide"> demo</span></button></>:<>
 <a className="badge" href="/demo">Demo</a><a className="bell" aria-label={'Notifications '+unread.length} href={'/notifications?role='+role+'&pid='+pid}><Bell size={19}/>{unread.length}</a>
 <select aria-label="Switch role" value={role} onChange={e=>{const r=e.target.value;go(c&&r==='Resident'&&!c.notices.length&&!c.fine?'/resident?pid='+pid:c&&r!=='Inspector'?(r==='Resident'?'/resident':'/violations')+'?id='+c.id:roles.find(x=>x[0]===r)[1])}}>{roles.map(([r])=><option key={r}>{r}</option>)}</select>
 <b className="avatar wide" title={actor}>{actor?.split(' ').map(x=>x[0]).join('').slice(0,2)}</b></>}</div>
 <main className="surface">{!plain&&<div className="crumb"><a href="/demo">Greenhaven Estates</a> / {title} · {actor}</div>}
 <Suspense fallback={<p>Loading workspace…</p>}>{View?<View key={url} {...props}/>:noticePage||page==='audit'?<>
 <h1>{title}</h1><div className="panel"><div className="spread"><p>UTC · Checks run on load and after changes. No background jobs or automatic fines.</p><div className="row"><button onClick={()=>{refresh(tick+1);notify('Compliance checks complete')}}>Run Compliance Checks</button>{noticePage&&<button className="secondary" onClick={()=>read(notes)}>Mark all read</button>}</div></div></div>
 {(noticePage?notes:db.events).map(e=><a key={e.id} className="entry" href={e.url||destination(db,e.record)} onClick={async ev=>{if(noticePage){ev.preventDefault();await read([e]);go(e.url)}}}><div><strong>{e.title||e.action}</strong> · {e.record}<div className="muted">{e.actor} {e.role} · {e.date.slice(0,16).replace('T',' ')} UTC</div>{!noticePage&&<div>{e.from||'New'} → {e.to||'Updated'} {e.reason&&' · '+e.reason}</div>}</div>{noticePage&&!db.read.includes(e.key)&&<span className="badge">Unread</span>}<ArrowRight size={17}/></a>)}</>:<Demo {...props}/>}</Suspense>
 </main></div>{message&&<div role="status" className="toast">{message}</div>}{error&&<div className="toast" role="alert">{error} <button onClick={()=>fail('')}>Dismiss</button></div>}</div>
}
createRoot(document.getElementById('root')).render(<App/>)
