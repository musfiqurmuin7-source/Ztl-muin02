import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,CalendarDays,Check,ChevronRight,ClipboardCheck,FilePenLine,Image,Plus,Save,ScanLine,Search,ShieldCheck,LoaderCircle} from 'lucide-react'
import {detect} from './vision'
import Evidence,{Zoom} from './Evidence'
import './inspect.css'

const checks=['Vegetation','Waste','Exterior','Fences','Parking','Structures','Signage','Building condition','Shared access']
const mapping=[101,102,104,105,103,107,107,104,106]
const types=['Routine','Complaint','Follow-up','Safety','Maintenance']
const priorities=['Low','Normal','High','Urgent']
const format=s=>new Date(s).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC'
const options=items=>items.map(x=><option key={x}>{x}</option>)
const now=()=>new Date().toISOString()
const addr=(db,id)=>db.properties.find(p=>p.id===id)?.address||id
const steps=['Visit','Checklist','Evidence','Review']
const markers=['Pass','Potential Violation','Not Applicable']
function ViewResults({analysis}) {
  return <div className="in-result">
    <div className="row"><span className="badge"><ScanLine size={15}/> {analysis.source}</span><small>Human review required</small></div>
    <h3>{analysis.observation}</h3>
    <p>{analysis.detail}</p>
    <div className="in-facts">
      <span><small>Active match at analysis</small>{analysis.policy||'No rule matched'}</span>
      <span><small>Suggested priority</small>{analysis.priority}</span>
      <span><small>Uncertainty</small>Object appearances can be misleading. The model cannot establish permission, fault or ownership.</span>
      <span><small>Needs verification</small>{analysis.missing}</span>
      <span><small>Suggested next step</small>{analysis.remedy||'Review the photo and document any visible concern manually.'}</span>
    </div>
  </div>
}

function InspectionList({db,q,go}){
  const [filter,setFilter]=useState(q.get('status')||'All')
  const [search,setSearch]=useState(q.get('q')||'')
  const [staff,setStaff]=useState('')
  const selected=db.inspections.find(i=>i.id===q.get('id'))
  if(selected) return <VisitDetails item={selected} db={db} go={go}/>
  const list=db.inspections.filter(i=> (filter==='All'||filter===i.status||filter===i.type) && (!staff||staff===i.inspector) && [i.id,i.pid,i.inspector,addr(db,i.pid),i.type].join(' ').toLowerCase().includes(search.toLowerCase())).sort((a,b)=>['Draft','Scheduled','Completed'].indexOf(a.status)-['Draft','Scheduled','Completed'].indexOf(b.status)||(a.status==='Scheduled'?1:-1)*a.date.localeCompare(b.date))
  return <>
    <div className="spread"><div><h1>Inspections</h1><p className="muted">Plan visits, resume fieldwork and review completed inspections.</p></div>
      <div className="row"><button className="secondary" onClick={()=>go('/inspections/new?schedule=1')}><CalendarDays size={17}/>Schedule visit</button>
      <button onClick={()=>go('/inspections/new')}><Plus size={18}/>New inspection</button></div>
    </div>
    <div className="panel in-list">
      <div className="in-tools">
        <label><span className="row"><Search size={15}/>Find a visit</span><input type="search" placeholder="Address or ID" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <label>Inspector<select value={staff} onChange={e=>setStaff(e.target.value)}><option value="">All inspectors</option>{options(db.inspectors)}</select></label>
        <label>Show<select value={filter} onChange={e=>setFilter(e.target.value)}>{options(['All','Scheduled','Draft','Follow-up','Completed'])}</select></label>
      </div>
      <div className="in-filters row">{['All','Scheduled','Draft','Follow-up','Completed'].map(f=><button key={f} className={f===filter?'':'secondary'} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f} · {f==='All'?db.inspections.length:db.inspections.filter(i=>[i.type,i.status].includes(f)).length}</button>)}</div>
      {!list.length && <p>No matching visits. Try another filter or schedule a visit.</p>}
      {list.map(i=><div key={i.id} className="in-visit">
        <div><b>{addr(db,i.pid)}</b><small>{i.id} · {i.type}</small></div>
        <div><b>{i.inspector}</b><small>{format(i.date)}</small></div>
        <span className={'badge in-'+i.status}>{i.status==='Completed'?<ClipboardCheck size={14}/>:i.status==='Draft'?<FilePenLine size={14}/>:<CalendarDays size={14}/>} {i.status}</span>
        <div className="row">{i.status!=='Completed'&&<button onClick={()=>go('/inspections/new?id='+i.id)}>{i.status==='Draft'?'Resume':'Start'}</button>}
        <button className="secondary" aria-label={'View '+i.id} onClick={()=>go('/inspections?id='+i.id)}>View <ChevronRight size={15}/></button></div>
      </div>)}
    </div>
  </>
}

function VisitDetails({item:i,db,go}){
  const linked=db.cases.find(c=>c.inspectionId===i.id)
  return <>
    <button className="secondary" onClick={()=>go('/inspections')}><ArrowLeft size={16}/>Inspections</button>
    <div className="spread in-title"><div><h1>{addr(db,i.pid)}</h1><p>{i.id} · {i.status}</p></div><div className="row">
      {i.status!=='Completed'&&<button onClick={()=>go('/inspections/new?id='+i.id)}>{i.status==='Draft'?'Resume':'Start inspection'}</button>}
      {linked&&<button onClick={()=>go('/violations?id='+linked.id)}>View case {linked.id}</button>}
      <button className="secondary" onClick={()=>go('/inspections/new?schedule=1&type=Follow-up&pid='+i.pid)}>Schedule follow-up</button>
    </div></div>
    <div className="panel">
      <div className="in-facts"><span><small>Inspector</small>{i.inspector}</span><span><small>Visit</small>{format(i.date)}</span><span><small>Type</small>{i.type}</span><span><small>Priority</small>{i.priority||'Normal'}</span></div>
      {i.description&&<p>{i.description}</p>}
      {i.status==='Completed'&&!linked&&<p className="badge">Completed without a case</p>}
      {i.checklist?.map?.(c=><div className="in-review" key={c.name}><strong>{c.name}</strong><span>{c.result}</span><span>{c.note}</span></div>)}
    </div>
    {!!i.photos?.length&&<div className="panel"><h2>Evidence</h2><div className="grid">{i.photos.map((src,j)=><div key={j}><Zoom src={src}/><small>{i.labels?.[j]?.label||'Photo'} · {format(i.labels?.[j]?.date||i.date)} {i.labels?.[j]?.caption}</small></div>)}</div></div>}
    {i.analysis&&<div className="panel"><ViewResults analysis={i.analysis}/><p><b>Decision</b> · {i.decision||'Pending'}</p><p>{i.reason}</p></div>}
  </>
}

function Wizard({db,go,q,path,commit,existing}){
  const ai=path==='/ai-detection'||existing?.ai
  const guide=q.has('guide')||existing?.guide
  const schedule=q.has('schedule')
  const active=db.rules.filter(r=>r.enabled)
  const properties=db.properties.filter(p=>!p.archived)
  const [form,set]=useState(()=>({
    id:existing?.id||'IN-'+crypto.randomUUID().slice(0,8).toUpperCase(),pid:properties.find(p=>p.id===q.get('pid'))?.id||properties[0]?.id,
    inspector:db.inspectors[0],type:types.includes(q.get('type'))?q.get('type'):(guide?'Complaint':'Routine'),
    date:new Date(Date.now()+(schedule?86400000:0)).toISOString(),priority:'Normal',
    checklist:checks.map(name=>({name,result:'Not Applicable',note:''})),photos:[],labels:[],selected:0,
    ruleId:active.find(r=>r.id==='CG-102')?.id||active[0]?.id,description:'',concern:false,
    decision:'',reason:'',analysis:null,guide,ai,step:guide||ai?2:0,...existing,
  }))
  const patch=p=>set(f=>({...f,...p}))
  const [error,warn]=useState('')
  const [progress,busy]=useState('')
  const [saving,pending]=useState(false)
  const abort=useRef(null)
  const locked=useRef(false)
  useEffect(()=>()=>abort.current?.abort(),[])
  const {step,photos,selected,checklist,analysis,decision,description,concern,ruleId,pid,priority,inspector}=form
  const rule=active.find(r=>r.id===ruleId)
  const current=photos[selected]
  const next=s=>{warn('');patch({step:s});window.scrollTo(0,0)}
  const control=key=>({value:form[key]||'',onChange:e=>patch({[key]:e.target.value})})
  const photoChange=images=>{
    const demo=images.includes('/before.webp') && !ai
    const labels=images.map(src=>form.labels?.[photos.indexOf(src)]||{date:now(),label:src==='/after.webp'?'After':'Before',caption:''})
    patch({photos:images,labels,analysis:null,decision:'',reason:'',selected:0,
      ...(analysis?{concern:false,description:''}:{}),
      ...(demo&&(!description||guide)&&active.some(r=>r.id==='CG-102')?{ruleId:'CG-102',description:'Bags and boxes appear to block the sidewalk.',concern:true}:{}),
      ...(!demo&&description==='Bags and boxes appear to block the sidewalk.'?{description:'',concern:false}:{})
    })
    warn('')
  }
  const analyze=async()=>{
    if(!current||progress)return
    warn('')
    const controller=new AbortController()
    abort.current=controller
    try{
      const result=await detect(current,busy,controller.signal)
      const policy=active.find(r=>r.id==='CG-'+result.number)
      patch({analysis:{...result,date:now(),index:selected,ruleId:policy?.id,policy:policy&&policy.id+' · '+policy.category,remedy:policy?.remedy},decision:'',reason:'',concern:false,description:''})
    }catch{if(!controller.signal.aborted)warn('Analysis is unavailable. Retry or continue with a manual decision. Your evidence is still attached.')}
    finally{if(!controller.signal.aborted)busy('')}
  }
  const decide=d=>{
    const accepted=d==='Accept'||d==='Edit'
    patch({decision:d,reason:d==='Accept'?'Reviewed the selected image and agreed with the observation.':'',concern:accepted&&!!analysis.ruleId,
      description:accepted?analysis.observation:'',ruleId:accepted&&analysis.ruleId||ruleId,priority:accepted?analysis.priority:priority})
    warn('')
  }
  const updateCheck=(i,changes)=>{
    const updated=checklist.map((c,index)=>index===i?{...c,...changes}:c)
    const first=updated.findIndex(c=>c.result==='Potential Violation')
    const r=active.find(r=>r.id==='CG-'+mapping[first])
    patch({checklist:updated,...(!analysis?{concern:first>=0,ruleId:r?.id||ruleId,description:updated.filter(c=>c.result==='Potential Violation').map(c=>c.name+' • '+(c.note.trim()||'Potential violation observed during inspection')).join('. ')}:{})})
  }
  const save=async status=>{
    if(locked.current)return
    if(!properties.some(p=>p.id===pid)||!form.date)return warn('Choose an active property and a valid visit time.')
    if(status==='Scheduled' && Date.parse(form.date)<Date.now()) return warn('Choose a future visit time.')
    const completed=status==='Completed'
    if(completed){
      if(guide&&!photos.length)return warn('Select the blocked access photo to continue the guide.')
      if(analysis&&!decision)return warn('Choose a human review decision first.')
      if(analysis&&!form.reason.trim())return warn('Please explain your decision.')
      if(decision==='Request more evidence')return warn('Save this request as a draft to collect additional evidence.')
      if(concern&&(!rule||!description.trim()))return warn('Select an active rule and describe the concern.')
    }
    locked.current=true;pending(true)
    const draft={...form,status,updated:now()}
    const id='CG-'+new Date().getFullYear()+'-'+String(db.cases.length+1).padStart(4,'0')
    const filing=completed&&concern
    const record=filing?id:form.id
    const source=analysis&&decision!=='Reject'?'MobileNet v1 + human review':'Manual'
    const finding={id,pid,inspectionId:form.id,ruleId,description:description.trim(),priority,inspector,officer:'Community office',date:now(),due:'',status:'Pending Review',photos,notices:[],corrections:[],appeals:[],transactions:[],fine:0,source}
    const target=filing?'/violations?id='+id+(guide?'&guide=1':''):completed?'/inspections?id='+form.id:'/inspections'
    try{
      await commit(filing?'Submitted for review':completed?'Inspection completed':status==='Scheduled'?'Visit scheduled':decision==='Request more evidence'?'Evidence requested':'Draft saved',record,d=>{
        const index=d.inspections.findIndex(i=>i.id===form.id)
        if(d.inspections[index]?.status==='Completed'||d.cases.some(c=>c.inspectionId===form.id))throw Error('This inspection has already been submitted.')
        if(filing&&(!d.rules.some(r=>r.id===ruleId&&r.enabled)||d.cases.some(c=>c.id===id)))throw Error('The workspace changed. Reopen this inspection.')
        if(index<0)d.inspections.unshift(draft)
        else d.inspections[index]=draft
        if(filing)d.cases.unshift(finding)
      },form.reason||form.description||addr(db,pid),target)
    }catch(e){warn(e.message)}
    finally{locked.current=false;pending(false)}
  }
  if(!properties.length)return <div className="panel"><h2>Register a property first</h2><button onClick={()=>go('/properties')}>Property registry</button></div>
  const propertyControl=<label>Property<select {...control('pid')}>{properties.map(p=><option value={p.id} key={p.id}>{p.address} · {p.id}</option>)}</select></label>
  const policyControl=<label>Applicable policy<select {...control('ruleId')}>{!rule&&<option value="">Select an active rule</option>}{active.map(r=><option key={r.id} value={r.id}>{r.id} · {r.category}</option>)}</select></label>
  return <>
    <div className="spread in-title"><div><h1>{schedule?'Schedule visit':ai?'AI detection':existing?.status==='Draft'?'Resume inspection':'New inspection'}</h1>
      <p className="muted">{addr(db,pid)} · {inspector}</p></div>
      {!schedule&&<button className="secondary" disabled={saving||!!progress} onClick={()=>save('Draft')}><Save size={17}/>Save draft</button>}
    </div>
    {guide&&<div className="panel in-guide"><div className="spread"><b>Resolve a violation in 90 seconds</b><button className="secondary" onClick={()=>go('/inspections')}>Skip guide</button></div><p>{step===2?'Choose Blocked access, then analyze the evidence or review the manual observation.':'Review the concern under CG-102. Submit it for administrator review.'}</p></div>}
    {!ai&&!schedule&&<ol className="in-steps">{steps.map((s,j)=><li key={s} className={j<=step?'done':''} aria-current={j===step?'step':undefined}><b>{j<step?<Check size={14}/>:j+1}</b>{s}</li>)}</ol>}
    <fieldset disabled={saving||!!progress} className="in-scope">
    {step===0&&<div className="panel">
      <h2>Visit details</h2><div className="grid">{propertyControl}
      <label>Inspection type<select {...control('type')}>{options(types)}</select></label>
      <label>Inspector<select {...control('inspector')}>{options(db.inspectors)}</select></label>
      <label>Priority<select {...control('priority')}>{options(priorities)}</select></label>
      <label>Visit time (UTC)<input type="datetime-local" value={form.date?.slice(0,16)} onChange={e=>patch({date:e.target.value?new Date(e.target.value+'Z').toISOString():''})}/></label>
      </div></div>}
    {step===1&&<div className="panel">
      <div className="spread"><h2>Inspection checklist</h2><button className="secondary" onClick={()=>patch({checklist:checklist.map(c=>({...c,result:c.result==='Not Applicable'?'Pass':c.result}))})}>Pass remaining</button></div>
      <p className="muted">Mark any concern for review. Unchecked items stay Not Applicable.</p>
      {checklist.map((c,i)=><div className="in-check" key={c.name}>
        <b>{c.name}</b><select value={c.result} className={c.result==='Potential Violation'?'flag':''} aria-label={c.name} onChange={e=>updateCheck(i,{result:e.target.value})}>{options(markers)}</select>
        <input placeholder="Notes (optional)" aria-label={c.name+' notes'} maxLength={220} value={c.note} onChange={e=>updateCheck(i,{note:e.target.value})}/>
      </div>)}
    </div>}
    {step===2&&<>
      {ai&&<div className="panel grid">{propertyControl}{policyControl}</div>}
      <div className="in-grid">
        <div className="panel"><h2>Visual evidence</h2>
          <Evidence photos={photos} onChange={photoChange} labels={form.labels} onLabels={labels=>patch({labels})} selected={selected} onSelect={j=>patch({selected:j,...(j!==selected&&analysis?{analysis:null,decision:'',concern:false,description:''}:{})})}/>
        </div>
        <div className="panel">
          <div className="spread"><h2>Analyze photo</h2><span className="badge"><ShieldCheck size={14}/> On device</span></div>
          {current?<Zoom src={current} caption={'Selected photo '+(selected+1)}/>:<div className="in-empty"><Image size={34}/>Choose a photo to preview it here.</div>}
          <p className="muted">MobileNet checks image features against two reference scenes and object classes. It can miss issues or misclassify objects. Photos stay in your browser.</p>
          <button className="in-analyze" disabled={!current} onClick={analyze}>{progress?<LoaderCircle size={18}/>:<ScanLine size={18}/>}<span aria-live="polite">{progress||'Analyze Evidence'}</span></button>
          {!analysis&&!ai&&<p className="muted">Optional. Continue to review for a manual decision.</p>}
          {!analysis&&!ai&&photos.includes('/before.webp')&&<p><b>Example observation</b> · Bags and boxes appear to block the sidewalk.</p>}
        </div>
      </div>
    </>}
    {step===3&&<div className="panel">
      <div className="spread"><h2>Inspection summary</h2><span className="badge">{form.type}</span></div>
      <p>{format(form.date)} · {photos.length} photos · {checklist.filter(c=>c.result==='Potential Violation').length} flagged checks</p>
      <div className="in-thumbs">{photos.map((src,i)=><Zoom src={src} key={i}/>)}</div>
      {checklist.filter(c=>c.result!=='Not Applicable').map(c=><div className="in-review" key={c.name}><b>{c.name}</b><span>{c.result}</span><span>{c.note}</span></div>)}
    </div>}
    {analysis&&step>=2&&<div className="panel">
      <ViewResults analysis={analysis}/>
      <h3>Human review</h3>
      <div className="row">{['Accept','Edit','Reject','Request more evidence'].map(d=><button key={d} aria-pressed={decision===d} className={decision===d?'':'secondary'} onClick={()=>decide(d)}>{d}</button>)}</div>
      {decision&&<label className="in-reason">Decision reason<input maxLength={500} placeholder="Explain your review" {...control('reason')}/></label>}
    </div>}
    {(ai||step===3||step===2&&decision)&&decision!=='Request more evidence'&&<div className="panel">
      <h2>{analysis?'Inspector decision':'Manual review'}</h2>
      <div className="row"><button className={!concern?'':'secondary'} aria-pressed={!concern} onClick={()=>patch({concern:false})}>No case needed</button>
      <button className={concern?'':'secondary'} aria-pressed={concern} onClick={()=>patch({concern:true})}>Report concern</button></div>
      {concern&&<><div className="grid in-reason">{policyControl}<label>Priority<select {...control('priority')}>{options(priorities)}</select></label></div>
        <p>{rule?.description}</p><label>Observed condition<textarea rows={3} maxLength={2200} placeholder="Describe what you can verify" {...control('description')}/></label>
        <p className="muted">A human administrator must confirm this finding. No automatic notices or fines.</p></>}
    </div>}
    {error&&<p className="in-error" role="alert">{error}</p>}
    <div className="spread in-actions">
      <button className="secondary" onClick={()=>step&&!ai?next(step-1):go('/inspections')}><ArrowLeft size={16}/>{step&&!ai?'Back':'Inspections'}</button>
      {schedule?<button onClick={()=>save('Scheduled')}>Schedule visit <CalendarDays size={17}/></button>
      :decision==='Request more evidence'&&step>=2?<button onClick={()=>form.reason.trim()?save('Draft'):warn('Add a reason for the request.')}>Save evidence request</button>
      :step===3||ai||step===2&&decision?<button onClick={()=>save('Completed')}>{concern?'Submit for review':'Complete inspection'} <ArrowRight size={16}/></button>
      :<button onClick={()=>!form.date?warn('Choose a visit time.'):guide&&step===2&&!photos.length?warn('Choose the Blocked access example.'):next(step+1)}>{step===2?'Review':'Next'} <ArrowRight size={16}/></button>}
    </div>
    </fieldset>
  </>
}

export default function Inspect(props) {
  const {db,q,path}=props
  const existing=db.inspections.find(i=>i.id===q.get('id'))
  return <section className="cg-inspect">{path==='/inspections'||existing?.status==='Completed'?<InspectionList key={q.toString()} {...props}/>:<Wizard key={path+q.toString()} {...props} existing={existing}/>}</section>
}
