import React,{useState} from 'react'
import {ArrowRight,Plus,MapPin,CalendarDays,ClipboardCheck,House,CheckCircle2,AlertTriangle} from 'lucide-react'
import {active,balance,money} from './model'
const types=['House','Townhouse','Condo','Apartment','Commercial','Other']
const terms=[['category','Category'],['description','Policy description'],['remedy','Required remedy'],['days','Correction window in days','days'],['fine','Suggested fine in USD','money'],['repeat','Repeat policy']]
const fields=[['address','Street address'],['community','Community',['Greenhaven Estates']],['block','Block'],['unit','Unit'],['type','Property type',types],['occupancy','Occupancy',['Occupied','Vacant','Unknown']],['owner','Owner'],['resident','Resident'],['contact','Resident contact'],['notes','Property notes'],['coordinates','Coordinates (optional)']]
export default function Registry({db,commit,path,q,go}){
 const rules=path==='/settings/rules',key=rules?'rules':'properties',single=rules?'rule':'property',list=db[key],id=q.get('id'),item=list.find(x=>x.id===id)
 const [phrase,search]=useState(''),[sort,order]=useState('ID'),[kind,filter]=useState(''),[status,choose]=useState(q.get('filter')||''),[error,warn]=useState('')
 const compliant=p=>!db.cases.some(c=>c.pid===p.id&&active(c))
 const tag=p=>rules?(p.enabled?'Active':'Disabled'):p.archived?'Archived':compliant(p)?'Compliant':'Action required'
 const badge=p=><span className="badge" style={tag(p)==='Action required'?{background:'#fff4df',color:'#995008'}:{}}>{tag(p)==='Action required'?<AlertTriangle size={14}/>:<CheckCircle2 size={14}/>}{tag(p)}</span>
 const page=x=>path+'?id='+x.id
 const back=<p><a href={path}>← All {key}</a></p>
 function toggle(x){
 const action=rules?x.enabled?'Disable':'Enable':x.archived?'Restore':'Archive'
 if(confirm(action+' '+x.id+'? Linked history will be preserved.'))commit(action+' '+single,x.id,d=>{const target=d[key].find(y=>y.id===x.id);if(rules)target.enabled=!x.enabled;else target.archived=!x.archived},x.address||x.category)
 }
 if(q.has('new')||item&&(q.has('edit')||rules)){
 const newId=item?.id||(rules?'CG-'+(101+list.length):'P'+String(list.length+1).padStart(3,'0'))
 function save(e){
 e.preventDefault()
 const form=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
 const required=rules?terms.map(([k])=>k):['address','resident']
 if(required.some(k=>!form[k]))return warn('Complete the required fields.')
 if(list.some(x=>x.id!==newId&&(rules?x.category.toLowerCase()===form.category.toLowerCase():x.address.toLowerCase()===form.address.toLowerCase()&&x.unit.toLowerCase()===form.unit.toLowerCase())))return warn('This '+single+' already exists.')
 if(rules){form.days=Number(form.days);form.fine=Math.round(Number(form.fine)*100)}
 commit((item?'Updated ':'Registered ')+single,newId,d=>{
 if(item)Object.assign(d[key].find(x=>x.id===newId),form)
 else d[key].push({id:newId,...(rules?{enabled:true}:{archived:false}),...form,createdAt:new Date().toISOString()})
 },item?Object.keys(form).filter(k=>item[k]!==form[k]).map(k=>k+' → '+form[k]).join(' · '):form.address||form.category,rules?path:path+'?id='+newId)
 }
 return <>{back}<h1>{item?'Edit':'New'} {single} · {newId}</h1><p className="muted">{rules?'Fictional policy • issued notices keep their original terms.':'Use fictional names and contact details only.'}</p>
 <form className="panel" onSubmit={save}><div className="grid">{(rules?terms:fields).map(([k,t,opts])=>{
 const numeric=['days','money'].includes(opts),required=rules||['address','resident'].includes(k)
 const props={name:k,required,defaultValue:k==='fine'?(item?.fine??10000)/100:item?.[k]??(k==='days'?7:'')}
 return <label key={k}>{t}{required?' *':''}{Array.isArray(opts)?<select {...props}>{opts.map(o=><option key={o}>{o}</option>)}</select>:['description','remedy','notes'].includes(k)?<textarea maxLength={800} rows="3" {...props}/>:<input type={numeric?'number':'text'} step={k==='fine'?'0.01':1} min={k==='fine'?0:1} max={k==='fine'?100000:365} maxLength={180} {...props}/>}</label>
 })}</div>{error&&<p role="alert" style={{color:'#b42318'}}>{error}</p>}<div className="row" style={{marginTop:24}}><button>{item?'Save changes':rules?'Create rule':'Register property'}</button><a className="btn secondary" href={item&&!rules?page(item):path}>Cancel</a></div></form></>
 }
 if(item){
 const cases=db.cases.filter(x=>x.pid===id),visits=db.inspections.filter(x=>x.pid===id),events=db.events.filter(e=>[id,...cases.map(x=>x.id),...visits.map(x=>x.id)].includes(e.record))
 return <>{back}<div className="spread"><h1>{item.address} {item.unit}</h1>{badge(item)}</div><p className="muted">{id} · {item.community} · {money(cases.reduce((n,x)=>n+balance(x),0))} outstanding</p>
 <div className="panel"><div className="grid">{fields.slice(2).map(([k,t])=><div key={k}><small className="muted">{t}</small><div>{item[k]||'—'}</div></div>)}</div><hr style={{border:'1px solid #eef2f7',margin:'20px 0'}}/><div className="row">{!item.archived&&<><a href={'/inspections/new?pid='+id} className="btn"><ClipboardCheck size={17}/>Start inspection</a><a href={'/inspections/new?pid='+id+'&schedule=1'} className="btn secondary"><CalendarDays size={17}/>Schedule visit</a><a href={'/ai-detection?pid='+id} className="btn secondary">Open case</a></>}<a href={page(item)+'&edit=1'} className="btn secondary">Edit property</a><button className="secondary" onClick={()=>toggle(item)}>{item.archived?'Restore':'Archive'}</button></div></div>
 <div className="grid">{[['Cases & notices',cases,'/violations'],['Inspections & visits',visits,'/inspections']].map(([label,rows,target])=><section key={label}><h2>{label}</h2>{rows.length?rows.map(x=><a className="entry" key={x.id} href={target+'?id='+x.id}><div><b>{x.id} · {x.status}</b><div>{x.date.slice(0,10)} {x.notices&&' · '+x.notices.length+' notices'}</div></div>{x.photos[0]&&<img alt="Evidence" src={x.photos[0]} width="88" style={{borderRadius:8}}/>}<ArrowRight size={16}/></a>):<p className="muted">No linked records.</p>}</section>)}</div>
 <h2>Property timeline</h2>{events.length?events.map(e=><div className="entry" key={e.id}>{e.action} · {e.actor} · {e.date.slice(0,16).replace('T',' ')} UTC</div>):<p>No activity yet.</p>}</>
 }
 const data=list.filter(p=>[p.id,p.address,p.category,p.resident,p.owner].join(' ').toLowerCase().includes(phrase.toLowerCase())&&(!kind||kind===p.type)&&(!status||tag(p).toLowerCase()===status)).sort((a,b)=>sort==='ID'?a.id.localeCompare(b.id):(a.address||a.category).localeCompare(b.address||b.category,undefined,{numeric:true}))
 return <><div className="spread"><h1>{rules?'Community rules':'Property registry'}</h1><a className="btn" href={path+'?new=1'}><Plus size={17}/>New {single}</a></div>
 <p className="muted">{rules?'Review remedies, deadlines and suggested fines. Only enabled rules are available for new findings.':'Browse addresses, residents, balances and inspection history.'}</p>
 <div className="panel grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(160px,100%),1fr))'}}><label>Find {single}<input type="search" placeholder={rules?'Code or category':'Address, ID or resident'} value={phrase} onChange={e=>search(e.target.value)}/></label>
 {!rules&&<><label>Community<select><option>Greenhaven Estates</option></select></label><label>Property type<select value={kind} onChange={e=>filter(e.target.value)}><option value="">All types</option>{types.map(t=><option key={t}>{t}</option>)}</select></label></>}
 <label>Status<select value={status} onChange={e=>choose(e.target.value)}><option value="">All statuses</option>{(rules?['Active','Disabled']:['Compliant','Action required','Archived']).map(t=><option key={t} value={t.toLowerCase()}>{t}</option>)}</select></label>
 <label>Sort by<select value={sort} onChange={e=>order(e.target.value)}><option>ID</option><option>{rules?'Category':'Address'}</option></select></label></div>
 <p className="muted">{data.length} matching {key}</p>
 {data.map(p=>rules?<section className="panel" key={p.id}><div className="spread"><h2>{p.id} · {p.category}</h2>{badge(p)}</div><p>{p.description} {p.remedy}</p><div className="spread"><span className="muted">{p.days} days · {money(p.fine)} suggested · Repeat — {p.repeat}</span><div className="row"><a href={page(p)} className="btn secondary">Edit rule</a><button className="secondary" onClick={()=>toggle(p)}>{p.enabled?'Disable':'Enable'}</button></div></div></section>:<a key={p.id} href={page(p)} className="entry"><div className="row"><House size={19}/><div><strong>{p.address} {p.unit}</strong><div className="muted">{p.id} · {p.type} · {p.resident}</div></div></div><div className="row">{badge(p)}<ArrowRight size={16}/></div></a>)}</>
}
