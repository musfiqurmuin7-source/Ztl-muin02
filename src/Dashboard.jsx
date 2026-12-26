import React,{useState} from 'react'
import {ArrowUpRight,CalendarDays,CheckCircle2,ChevronRight,CircleDollarSign,ClipboardList,Clock3,Download,House,Printer,ScanLine,ShieldCheck,TriangleAlert} from 'lucide-react'
import {active,overdue,held,balance,money,today} from './model'
import {date,plusDays,total,sum,resolved,appeal,correction} from './caseLogic'
import './dashboard.css'

const newest=(a,b)=>b.date.localeCompare(a.date)
const pct=(a,b)=>b?Math.round(1000*a/b)/10+'%':'—'
const groups=(items,key)=>Array.from(items.reduce((m,x)=>m.set(key(x),(m.get(key(x))||0)+1),new Map())).sort((a,b)=>b[1]-a[1])
function download(rows){
 const cell=value=>{
  const str=String(value??'')
  return '"'+(/^(?:\s*[=+@\-]|[\r\n\t])/.test(str)?"'":"")+str.replaceAll('"','""')+'"'
 }
 const url=URL.createObjectURL(new Blob(['\uFEFF',rows.map(line=>line.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a')
 link.href=url
 link.download='CivicGuard-'+today()+'.csv'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function Bars({rows,format=String}){
 const max=Math.max(1,...rows.map(x=>x[1]))
 return rows.length?rows.map(([title,n],i)=><div className="dash-bar" key={title}>
 <div className="spread"><span>{title}</span><b>{format(n)}</b></div>
 <div><div style={{width:(100*n/max)+'%',background:['#059669','#3873ca','#0d9488','#7465bd'][i%4]}}/></div>
 </div>):<p className="muted">No records in this selection.</p>
}
function Trend({cases,visits,start}){
 const dates=[...cases,...visits].map(x=>x.date.slice(0,10)).sort()
 const first=start||dates[0]||today()
 const span=Math.max(1,1+(Date.parse(today())-Date.parse(first))/86400000)
 const bins=Math.min(span,7)
 const points=Array.from({length:bins},(_,i)=>{
  const from=plusDays(Math.floor(span*i/bins),first)
  const to=plusDays(Math.floor(span*(i+1)/bins),first)
  const count=items=>items.filter(x=>x.date>=from&&x.date<to).length
  return [from,to,count(cases),count(visits)]
 })
 const max=Math.max(1,...points.flatMap(x=>x.slice(2)))
 return <section className="panel"><h3>Activity over time</h3>
 <div className="row dash-legend"><span>Cases opened</span><span>Visits completed</span></div>
 <div className="dash-trend">{points.map(([from,to,c,v])=><div key={from} title={from+' through '+plusDays(-1,to)}>
 <div><i data-n={c} style={{height:c/max*95}}>{c}</i><i data-n={v} style={{height:v/max*95}}>{v}</i></div>
 <small>{Number(from.slice(5,7))}/{Number(from.slice(8))}</small>
 </div>)}</div><small className="muted">Period starts (month/day) • {date(first)} – {date(today())} UTC</small></section>
}
function List({title,rows,go,all}){
 return <section className="panel"><div className="spread"><h3>{title}</h3>{all&&<button className="dash-link" onClick={()=>go(all)}>View all <ArrowUpRight size={14}/></button>}</div>
 {rows.length?rows.map(([id,name,sub,status,url,tone])=>
 <button className="dash-item" key={id} onClick={()=>go(url)}><span>{name}<small>{sub}</small></span>{status&&<span className={'badge '+(tone||'')}>{status}</span>}<ChevronRight size={16}/></button>
 ):<p className="muted">Nothing here right now.</p>}</section>
}
function Overview({db,go,address,category}){
 const properties=db.properties.filter(p=>!p.archived)
 const violations=db.cases.filter(active)
 const compliant=properties.filter(p=>!violations.some(c=>c.pid===p.id))
 const scheduled=db.inspections.filter(x=>x.status==='Scheduled').sort((a,b)=>newest(b,a))
 const queue=db.cases.filter(c=>c.status==='Pending Review'||correction(c)||appeal(c)).sort(newest)
 const stats=[
 [ShieldCheck,'Compliance',pct(compliant.length,properties.length),'/properties?filter=compliant','leaf'],
 [House,'Registered properties',properties.length,'/properties'],
 [ClipboardList,'Active violations',violations.length,'/violations?filter=active'],
 [Clock3,'Pending reviews',db.cases.filter(c=>c.status==='Pending Review').length,'/violations?filter=pending','amber'],
 [TriangleAlert,'Overdue cases',db.cases.filter(overdue).length,'/violations?filter=overdue','red'],
 [CircleDollarSign,'Outstanding fines',money(sum(db.cases,balance)),'/fines?filter=balance'],
 [CheckCircle2,'Resolved & closed',db.cases.filter(resolved).length,'/violations?filter=resolved','leaf'],
 [CalendarDays,'Scheduled visits',scheduled.length,'/inspections?status=Scheduled']
 ]
 return <>
 <div className="spread"><div><h1>Community overview</h1><p className="muted">Greenhaven Estates • {date(today())} UTC</p></div>
 <div className="row"><button className="secondary" onClick={()=>go('/notifications')}><ShieldCheck size={17}/>Compliance checks</button><button onClick={()=>go('/inspections/new')}><ScanLine size={17}/>New inspection</button></div></div>
 <div className="dash-stats">{stats.map(([Icon,title,value,url,tone])=><button key={title} onClick={()=>go(url)}>
 <span><Icon className={tone||''} size={20}/>{title}</span><strong>{value}</strong></button>)}</div>
 <p className="muted">{compliant.length} of {properties.length} non-archived properties have no active confirmed violations.</p>
 <div className="dash-grid">
 <List title="Today's review queue" go={go} all="/violations" rows={queue.slice(0,6).map(c=>[c.id,address(c),category(c)+' • '+c.id,appeal(c)?'Appeal':correction(c)?'Correction':'Finding','/violations?id='+c.id])}/>
 <List title="Scheduled visits" go={go} all="/inspections?status=Scheduled" rows={scheduled.slice(0,6).map(v=>[v.id,address(v),v.type+' • '+v.inspector,date(v.date),'/inspections?id='+v.id])}/>
 </div>
 <List title="Recent activity" go={go} all="/audit" rows={[...db.events].sort(newest).slice(0,4).map(e=>[e.id,e.action,e.actor+' • '+e.record,date(e.date,true),'/audit'])}/>
 </>
}

export default function Dashboard({db,path,go}){
 const [days,period]=useState(path==='/dashboard'?'30':''),[pid,property]=useState(''),[rule,policy]=useState(''),[community,area]=useState('')
 const overview=path==='/dashboard'
 const start=days?plusDays(1-Number(days)):''
 const prop=x=>db.properties.find(p=>p.id===x.pid)
 const address=x=>prop(x)?.address||x.pid
 const category=c=>c.policy?.category||db.rules.find(r=>r.id===c.ruleId)?.category||c.ruleId
 const location=x=>prop(x)?.community||'Greenhaven Estates'
 const included=x=>(!pid||x.pid===pid)&&(!community||location(x)===community)&&x.date>=start&&x.date.slice(0,10)<=today()
 const cases=db.cases.filter(c=>included(c)&&(!rule||c.ruleId===rule)).sort(newest)
 const visits=db.inspections.filter(v=>included(v)&&(!rule||db.cases.some(c=>c.inspectionId===v.id&&c.ruleId===rule)))
 const finished=visits.filter(x=>x.status==='Completed')
 const repeats=groups(cases.filter(c=>active(c)||resolved(c)),c=>c.pid).filter(x=>x[1]>1)
 const durations=cases.filter(resolved).map(c=>{
  const at=c.resolvedAt||db.events.find(e=>e.record===c.id&&e.to==='Resolved')?.date
  return (Date.parse(at)-Date.parse(c.date))/86400000
 }).filter(n=>n>=0)
 const collected=c=>total(c,'Payment'),waived=c=>total(c,'Waiver')
 const finance=[['Assessed',sum(cases,c=>c.fine)],['Collected',sum(cases,collected)],['Outstanding',sum(cases,balance)],['Waived',sum(cases,waived)]]
 const exportCSV=()=>download([
 ['Record','ID','Property ID','Community','Address','Date UTC','Status','Category or type','Deadline','Held','Appeals','Assessed USD','Paid USD','Waived USD','Outstanding USD'],
 ...cases.map(c=>['Case',c.id,c.pid,location(c),address(c),c.date,c.status,category(c),c.due,!!held(c),c.appeals.map(a=>a.status).join(' / '),...[c.fine,collected(c),waived(c),balance(c)].map(n=>(n/100).toFixed(2))]),
 ...visits.map(v=>['Inspection',v.id,v.pid,location(v),address(v),v.date,v.status,v.type,'','','','','','',''])
 ])
 const deadlines=cases.filter(c=>active(c)&&c.due).sort((a,b)=>a.due.localeCompare(b.due))
 return <div className="dash">
 {overview&&<Overview {...{db,go,address,category}}/>}
 <div className="spread">
 {overview?<h2>Period activity</h2>:<h1>{path==='/compliance'?'Compliance report':'Community reports'}</h1>}
 <div className="row dash-export"><button className="secondary" onClick={()=>window.print()}><Printer size={16}/>Print</button><button onClick={exportCSV}><Download size={16}/>Export CSV</button></div>
 </div>
 <div className="dash-filters">
 <label>Period<select aria-label="Period" value={days} onChange={e=>period(e.target.value)}>{['7','30','90',''].map(d=><option value={d} key={d}>{d?'Last '+d+' days':'All time'}</option>)}</select></label>
 <label>Community<select aria-label="Community" value={community} onChange={e=>area(e.target.value)}><option value="">All communities</option>{Array.from(new Set(db.properties.map(p=>p.community||'Greenhaven Estates'))).map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Property<select aria-label="Property" value={pid} onChange={e=>property(e.target.value)}><option value="">All properties</option>{db.properties.map(p=><option value={p.id} key={p.id}>{p.address}</option>)}</select></label>
 <label>Category<select aria-label="Category" value={rule} onChange={e=>policy(e.target.value)}><option value="">All categories</option>{db.rules.map(r=><option key={r.id} value={r.id}>{r.category}</option>)}</select></label>
 </div>
 <p className="muted">Cases opened and visits dated in this period through today (UTC). Status and balances are current. Category filters include linked inspections only.</p>
 <div className="panel dash-summary">{[
 ['Cases opened',cases.length],['Overdue',cases.filter(overdue).length],['Properties with repeat violations',repeats.length],
 ['Visits completed',finished.length+' / '+visits.length],['Avg. resolution',durations.length?(sum(durations,n=>n)/durations.length).toFixed(1)+' days':'—']
 ].map(([key,n])=><div key={key}><strong>{n}</strong>{key}</div>)}</div>
 <div className="dash-grid">
 <Trend cases={cases} visits={finished} start={start}/>
 <section className="panel"><h3>Fine balances</h3><Bars rows={finance} format={money}/></section>
 <section className="panel"><h3>Cases by category</h3><Bars rows={groups(cases,category)}/></section>
 <section className="panel"><h3>Case status</h3><Bars rows={groups(cases,c=>c.status)}/></section>
 <section className="panel"><h3>Appeal outcomes</h3><Bars rows={groups(cases.flatMap(c=>c.appeals),a=>a.status)}/></section>
 <section className="panel"><h3>Inspections by status</h3><Bars rows={groups(visits,x=>x.status)}/></section>
 </div>
 {!overview&&<>
 <List go={go} title="Repeat violations" rows={repeats.map(([id,n])=>[id,address({pid:id}),id,n+' confirmed cases','/properties?id='+id])}/>
 <List go={go} title="Open correction deadlines" rows={deadlines.map(c=>[c.id,address(c),category(c)+' • '+c.id,(held(c)?'On hold • ':overdue(c)?'Overdue • ':'')+date(c.due),'/violations?id='+c.id,overdue(c)?'red':''])}/>
 <List go={go} title="Case records" rows={cases.map(c=>[c.id,address(c),date(c.date)+' • '+c.id,c.status,'/violations?id='+c.id])}/>
 </>}
 </div>
}
