import React,{useState,useRef,useEffect} from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft,ArrowRight,UserRound,ChevronRight,CheckCircle2,Clock3,AlertTriangle,Building2,ClipboardCheck,ScrollText,Printer,FileText,Scale,X,Coins,Camera,Pencil,Calendar,MailOpen,Bell,ShieldCheck,Flag,Eye} from 'lucide-react'
import Evidence from './Evidence'
import {balance,held,active,overdue,money,today} from './model'
import {now,date,plusDays,uid,sum,total,pending,appeal,correction,resolved,actionable,eligible,visible,lateFine,fineStatus,templates,parseAmount,issueText,receiptText,residentUpdate} from './caseLogic'
import './cases.css'

function Btn({children,icon:Icon,primary,link,onClick,type='button',...rest}){
 return <button type={type} className={'act'+(primary?' fill':link?' slim':'')} onClick={onClick} {...rest}>{Icon&&<Icon size={16}/>}{children}</button>
}
function Badge({children}){
 const kind=/paid$|resolved|closed|approved|compliant|waived|acknowledged|completed/i.test(children)&&!/^partially/i.test(children)?'good':/overdue|rejected/i.test(children)?'late':/pending|hold|due soon|information|appeal|high|urgent/i.test(children)?'warn':''
 const Icon=kind==='good'?CheckCircle2:kind==='late'?AlertTriangle:Clock3
 return <span className={'tag '+kind}><Icon size={13}/>{children}</span>
}
function Status({c}){return <div className="lineup"><Badge>{c.status}</Badge>{held(c)?<Badge>On hold</Badge>:overdue(c)?<Badge>Overdue</Badge>:null}</div>}
function Metrics({items}){
 return <div className="metrics">{Object.entries(items).map(([label,val])=><div key={label} className="pane packed"><span className="label">{label}</span><span className="raise">{val}</span></div>)}</div>
}
function Dialog({title,close,children}){
 const ref=useRef(null)
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}>
  <section className="inside stacked">
   <div className="lineup spread noprint"><h2>{title}</h2><Btn icon={X} aria-label="Close" onClick={close}/></div>
   {children}
  </section>
 </dialog>
}
function Document({text}){
 return <><pre className="doc quiet">{text}</pre><div className="lineup"><Btn icon={Printer} onClick={()=>window.print()}>Print / Save as PDF</Btn></div>
 {createPortal(<article className="cg-print">{text}</article>,document.body)}</>
}
const lookup=(items,id)=>items.find(x=>x.id===id)
const select=(a,b)=>String(a||'').localeCompare(String(b||''),undefined,{numeric:true})
const listInfo={
 '/violations':['Violations','Track findings from the first review through resolution.'],
 '/notices':['Notices','Prepare, issue and track notices delivered to the resident inbox.'],
 '/appeals':['Appeals','Review resident requests and document each decision.'],
 '/fines':['Fines & payments','All payments are simulated. No funds are transferred.']
}
function Board({db,go,path,q,commit}){
 const notices=path==='/notices',fines=path==='/fines',appeals=path==='/appeals'
 const [query,search]=useState(q.get('q')||'')
 const [filter,setFilter]=useState(q.get('filter')||'')
 const [sort,order]=useState('Recent')
 const [category,byRule]=useState('')
 const [priority,byPriority]=useState('')
 const [title,desc]=listInfo[path]||listInfo['/violations']
 const prop=c=>lookup(db.properties,c.pid)
 const rule=c=>c.policy||lookup(db.rules,c.ruleId)
 const matches={
  active:c=>active(c),pending:c=>c.status==='Pending Review',resolved:c=>resolved(c),overdue:c=>fines?lateFine(c):overdue(c),
  assess:c=>!c.fine&&eligible(c),balance:c=>balance(c)>0,
  ready:c=>!c.notices.length&&c.status==='Confirmed',issued:c=>!!c.notices.length,
  open:c=>appeal(c),decided:c=>c.appeals.length&&!appeal(c)
 }
 const appealCases=appeals?db.cases.filter(c=>visible(c)&&allowed(c,true).appeal):[]
 const controls=notices?{ready:'Ready to issue',issued:'Issued'}:fines?{assess:'Eligible to assess',balance:'Outstanding',overdue:'Overdue'}:appeals?{open:'Awaiting review',decided:'Decided'}:{active:'Active confirmed',pending:'Pending reviews',resolved:'Resolved & closed',overdue:'Overdue'}
 const statusOptions=notices||appeals?[]:fines?['Pending','Partially paid','Paid','Waived','On hold']:[...new Set(db.cases.map(c=>c.status))]
 const pool=db.cases.filter(c=>appeals?c.appeals.length:fines?c.fine||eligible(c):notices?c.notices.length||c.status==='Confirmed':true)
 const rows=pool.filter(c=>(!filter||(Object.hasOwn(matches,filter)?matches[filter](c):fines?fineStatus(c)===filter:c.status===filter))&&(!category||c.ruleId===category)&&(!priority||c.priority===priority)&&
  [c.id,c.pid,prop(c).resident,prop(c).address,c.officer,c.inspector,c.ruleId,rule(c)?.category,...c.notices.map(n=>n.id)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 .sort((a,b)=>sort==='Deadline'?select(a.due||'9999',b.due||'9999'):sort==='Address'?select(prop(a).address,prop(b).address):sort==='Balance'?balance(b)-balance(a):select(b.date,a.date))
 const count=fn=>pool.filter(fn).length
 const amount=fn=>money(sum(pool,fn))
 return <div className="stacked">
  <div className="lineup spread"><div className="packed"><h1>{title}</h1><p>{desc}</p></div>
   {!notices&&!appeals&&!fines&&<Btn primary icon={ClipboardCheck} onClick={()=>go('/inspections/new')}>New inspection</Btn>}
  </div>
  {fines?<Metrics items={{Assessed:amount(c=>c.fine),Collected:amount(c=>total(c,'Payment')),Outstanding:amount(balance),Waived:amount(c=>total(c,'Waiver')),Overdue:amount(c=>lateFine(c)?balance(c):0)}}/>:
   appeals?<div className="pane lineup spread"><div><h3>Pause enforcement on appeal</h3><p>Applies to new appeals. Existing holds keep their original terms.</p></div>
    <Btn onClick={()=>commit('Appeal hold policy changed','Greenhaven Estates',d=>{d.holdAppeals=db.holdAppeals===false},db.holdAppeals===false?'Enabled':'Disabled')}>{db.holdAppeals===false?'Off · Enable':'On · Disable'}</Btn></div>:
    notices?<Metrics items={{'Ready to issue':count(matches.ready),Delivered:sum(pool,c=>c.notices.length),Read:sum(pool,c=>c.notices.filter(n=>n.read).length),Acknowledged:sum(pool,c=>c.notices.filter(n=>n.ack).length)}}/>:
    <Metrics items={{'Pending review':count(matches.pending),'Active cases':count(active),Overdue:count(overdue),Resolved:count(resolved)}}/>}
  {appeals&&appealCases.length>0&&<form className="pane lineup spread" onSubmit={e=>{e.preventDefault();go('/resident?id='+new FormData(e.currentTarget).get('caseId')+'&action=appeal')}}>
   <div><h3>Try the resident appeal flow</h3><p>Select an eligible case to open its resident view.</p></div>
   <div className="filters lineup"><select name="caseId" aria-label="Eligible case">{appealCases.map(c=><option value={c.id} key={c.id}>{c.id} · {prop(c).address}</option>)}</select>
   <Btn type="submit" icon={Scale}>File as resident</Btn></div>
  </form>}
  <div className="pane stacked">
   <div className="filters lineup">
    <input type="search" placeholder="Case, address, ID or resident" aria-label="Search records" value={query} onChange={e=>search(e.target.value)}/>
    <select value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Status"><option value="">All statuses</option>{Object.entries(controls).map(([v,t])=><option key={v} value={v}>{t}</option>)}{statusOptions.map(s=><option key={s}>{s}</option>)}</select>
    <select aria-label="Category" value={category} onChange={e=>byRule(e.target.value)}><option value="">All categories</option>{db.rules.map(r=><option value={r.id} key={r.id}>{r.category}</option>)}</select>
    <select aria-label="Priority" value={priority} onChange={e=>byPriority(e.target.value)}><option value="">All priorities</option>{[...new Set(pool.map(c=>c.priority))].map(r=><option key={r}>{r}</option>)}</select>
    <select aria-label="Sort by" value={sort} onChange={e=>order(e.target.value)}>{['Recent','Deadline','Address','Balance'].map(s=><option key={s} value={s}>Sort by {s.toLowerCase()}</option>)}</select>
   </div>
   <div><span className="label">{rows.length} {rows.length===1?'record':'records'}</span>
    {rows.map(c=>{
     const n=c.notices.at(-1),a=c.appeals.at(-1)
     const value=fines?fineStatus(c):notices?n?n.ack?'Acknowledged':n.read?'Read':'Delivered':'Ready to issue':appeals?a.status:c.status
     const target=fines?!c.fine?'fine':'':notices?!n?'notice':'read':appeals&&appeal(c)?'appealReview':''
     return <button key={c.id} className="rowlink" onClick={()=>go('/violations?id='+c.id+(target?'&action='+target:''))}>
      <span><strong>{prop(c).address}</strong><small>{c.id} · {prop(c).resident}</small></span>
      <span>{rule(c)?.category}<small>{fines?c.fine?'Assessed '+money(c.fine):'Assess fine':notices?n?n.type:'Prepare notice':appeals?a.reason:c.priority+' · '+(c.officer||c.inspector)}</small></span>
      <span>{fines?<><strong>{money(balance(c))}</strong><small>Outstanding</small></>:<>{date(appeals?a.date:notices&&n?n.date:c.due)}<small>{appeals?'Submitted':notices&&n?'Issued':'Deadline'}</small></>}</span>
      <span className="lineup"><Badge>{value}</Badge>{held(c)&&value!=='On hold'?<Badge>On hold</Badge>:(fines?lateFine(c):overdue(c))?<Badge>Overdue</Badge>:null}</span>
      <ChevronRight className="arrow" size={18}/>
     </button>})}
    {!rows.length&&<p className="quiet">No matching records. Try another search or status.</p>}
   </div>
  </div>
 </div>
}
function allowed(c,isResident,r) {
 const hold=held(c),a=appeal(c)
 const issued=c.notices.length>0
 if(isResident)return {
  read:issued,correct:actionable(c)&&!a,
  appeal:active(c)&&!correction(c)&&!a,info:a?.status==='Information requested',
  pay:balance(c)>0&&!hold,receipt:c.transactions.length>0,photo:true
 }
 return {
  read:issued,receipt:c.transactions.length>0,photo:true,edit:!resolved(c)&&c.status!=='Rejected',
  notice:(active(c)||resolved(c))&&!hold,confirm:c.status==='Pending Review'&&r?.enabled,
  reject:c.status==='Pending Review',review:correction(c)&&!a,more:correction(c)&&!a,
  escalate:eligible(c),fine:eligible(c)&&!c.fine&&r?.fine>=0,waive:balance(c)>0,
  appealReview:!!a,close:c.status==='Resolved'
 }
}
function ActionForm({ctx}){
 const {db,c,p,r,save,go,modal,close,open,resident,guide}=ctx
 const {key,item}=modal
 const a=appeal(c),n=item||lookup(c.notices,ctx.q.get('notice'))||c.notices.at(-1)
 const [error,fail]=useState('')
 const [photos,setPhotos]=useState([])
 const [ref]=useState(()=>uid('N'))
 const [template,choose]=useState(()=>templates(c)[0])
 const [text,setText]=useState(()=>key==='notice'?issueText(c,p,r,template,ref):'')
 const [preview,setPreview]=useState(false)
 const [decision,vote]=useState('Request information')
 const [waive,adjust]=useState(false)
 const permitted=allowed(c,resident,r)
 const sizes={fine:r?.fine,pay:balance(c),waive:balance(c)}
 const [entered,change]=useState(()=>((sizes[key]||balance(c))/100).toFixed(2))
 const amount=parseAmount(entered,key==='fine'?1e8:balance(c))
 const reference=<small>{p.address} · {c.id} · {c.ruleId}</small>
 const submit=(title,button,ui,exec,disabled=false)=><Dialog title={title} close={close}>
  {reference}
  <form className="stacked" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));for(const k in values){if(typeof values[k]==='string')values[k]=values[k].trim()}
   if(Array.from(e.currentTarget.querySelectorAll('[required]')).some(el=>!el.value.trim()))return fail('Enter details in each required field.')
   fail('');exec(values)}}>
   {ui}
   {error&&<p role="alert" className="err">{error}</p>}
   <div className="lineup"><Btn primary type="submit" disabled={disabled}>{button}</Btn><Btn onClick={close}>Cancel</Btn></div>
  </form>
 </Dialog>
 const area=(label,name='reason',def='',required=true)=><label className="ctrl">{label}<textarea name={name} maxLength="1500" required={required} defaultValue={def}/></label>
 const amountField=<label className="ctrl">Amount (USD)<input name="amount" type="number" inputMode="decimal" min=".01" max={key==='fine'?1000000:balance(c)/100} step=".01" required value={entered} onChange={e=>change(e.target.value)}/>{!amount&&<span role="alert" className="err">Enter a positive amount up to {money(key==='fine'?1e8:balance(c))} with at most two decimals.</span>}</label>
 const transaction=(type,reason)=>({id:uid(type==='Payment'?'PAY':'ADJ'),date:now(),type,amount,reason})
 if((key==='photo'&&!item)||!Object.hasOwn(permitted,key)||!permitted[key])return <Dialog title="Action unavailable" close={close}><p>This action is unavailable for the current case status or role. Check the case history for a recent update.</p><Btn onClick={close}>Back to case</Btn></Dialog>
 switch(key){
  case 'photo':return <Dialog title="Evidence" close={close}><img alt="Case evidence" src={item} className="lightbox"/></Dialog>
  case 'receipt':return <Dialog title="Transaction receipt" close={close}><Document text={receiptText(c,p,item||c.transactions.at(-1))}/></Dialog>
  case 'read':return <Dialog title={n.type+' notice'} close={close}>
    <Document text={n.text}/>
    <div className="lineup noprint">{resident&&!n.ack?<Btn primary icon={CheckCircle2} onClick={()=>save('Notice acknowledged',x=>{
      const note=lookup(x.notices,n.id)
      note.read=note.read||now();note.ack=now()
      if(x.status==='Notice Issued')x.status='Awaiting Correction'
    },n.id)}>Acknowledge notice</Btn>:<Badge>{n.ack?'Acknowledged':n.read?'Read':'Delivered'}</Badge>}
    <Btn onClick={close}>Done</Btn></div>
   </Dialog>
  case 'confirm':return submit('Confirm case','Confirm violation',<>
   <div className="quiet packed"><b>{r.id} · {r.category}</b><p>{c.description}</p><p>{r.remedy}</p></div>
   <p>The property will count as noncompliant. The correction deadline is {date(plusDays(r.days))} UTC. Issuing a notice and assessing a fine are separate decisions.</p>
   {area('Review reason','reason','Evidence reviewed against '+r.id+' and condition confirmed.')}
  </>,v=>save('Case confirmed',x=>{x.status='Confirmed';x.policy={...r};x.due=plusDays(r.days);x.confirmedAt=now()},v.reason))
  case 'reject':return submit('Reject finding','Reject finding',area('Why is this finding being rejected?'),v=>save('Finding rejected',x=>{x.status='Rejected';x.resolution=v.reason},v.reason))
  case 'edit':return submit('Edit case','Save changes',<>
    <div className="twocol formpair">
    <label className="ctrl">Assigned officer<input name="officer" required maxLength="90" defaultValue={c.officer||c.inspector}/></label>
    <label className="ctrl">Priority<select name="priority" defaultValue={c.priority}>{[...new Set([c.priority,'Low','Normal','High','Urgent'])].map(s=><option key={s}>{s}</option>)}</select></label>
    </div>
    {c.status==='Pending Review'&&<label className="ctrl">Rule<select name="ruleId" defaultValue={c.ruleId} required>{db.rules.filter(rule=>rule.enabled).map(rule=><option value={rule.id} key={rule.id}>{rule.id} · {rule.category}</option>)}</select></label>}
    {active(c)&&<label className="ctrl">Correction deadline (UTC)<input type="date" name="due" required defaultValue={c.due}/></label>}
    {area('Observed condition','description',c.description)}
    {area('Internal notes · staff only','notes',c.notes,false)}
  </>,v=>save('Case edited',x=>Object.assign(x,v),'Assigned to '+v.officer+' · '+v.priority+(v.due?' · '+v.due:'')))
  case 'notice':return <Dialog title={preview?'Preview notice':'Create notice'} close={close}>
    {reference}
    {preview?<><pre className="doc quiet">{text}</pre><p>Issuing saves this copy to the resident inbox. No email or text message will be sent.</p>
    <div className="lineup"><Btn primary icon={ScrollText} onClick={()=>save('Notice issued',x=>{
     x.notices.push({id:ref,date:now(),type:template,text:text.trim(),policy:{...r},due:c.due,read:false,ack:false})
     if(x.status==='Confirmed')x.status='Notice Issued'
    },template+' · '+ref)}>Issue notice</Btn><Btn onClick={()=>setPreview(false)}>Edit notice</Btn></div></>:
    <><label className="ctrl">Template<select value={template} onChange={e=>{choose(e.target.value);setText(issueText(c,p,r,e.target.value,ref))}}>{templates(c).map(t=><option key={t}>{t}</option>)}</select></label>
     <label className="ctrl">Notice text<textarea rows="13" value={text} maxLength="6000" onChange={e=>setText(e.target.value)}/></label>
     <small>Changing the template replaces the draft. Issued notices retain their original policy and terms.</small>
     <Btn primary disabled={!text.trim()} icon={Eye} onClick={()=>setPreview(true)}>Preview notice</Btn></>}
   </Dialog>
  case 'correct':return submit('Submit correction','Submit correction',<>
    <p>Show what changed. For the walkthrough, select the <b>Cleared area</b> example.</p>
    <Evidence defaultLabel="After" photos={photos} onChange={setPhotos}/>
    {area('Notes for reviewer','notes',guide?'Waste removed and access restored.':'',false)}
   </>,v=>{if(!photos.length)return fail('Attach an after photo to continue.')
    save('Correction submitted',x=>{x.corrections.push({id:uid('FIX'),date:now(),notes:v.notes,photos});x.status='Correction Submitted'},v.notes||'After photo attached')})
  case 'review':return submit('Approve correction','Approve & resolve',<>
    <Compare c={c} view={false} open={open}/>
    {area('Resolution note','reason','The correction evidence shows the issue has been addressed.')}
    {balance(c)>0&&<p>Any outstanding balance remains on the account.</p>}
   </>,v=>save('Correction approved',x=>{x.status='Resolved';x.resolution=v.reason;x.resolvedAt=now()},v.reason))
  case 'more':return submit('Request more work','Send request',area('What still needs to change?'),v=>save('More work requested',x=>{x.status='Awaiting Correction';x.corrections.at(-1).feedback=v.reason},v.reason))
  case 'escalate':return submit('Escalate case','Escalate case',area('Reason for escalation'),v=>save('Case escalated',x=>{x.priority='Urgent';x.escalation=v.reason},v.reason))
  case 'close':return submit('Close resolved case','Close case',area('Closing note','reason','Resolution reviewed and recorded.'),v=>save('Case closed',x=>{x.status='Closed'},v.reason))
  case 'appeal':return submit('File appeal','Submit appeal',<>
    <p>{db.holdAppeals!==false?'Enforcement pauses while a reviewer considers your appeal.':'Deadlines remain active during review under the current community policy.'}</p>
    <label className="ctrl">Reason<select name="reason"><option>Incorrect finding</option><option>Already corrected</option><option>Need more time</option><option>Fine disputed</option><option>Other</option></select></label>
    {area('Explanation','explanation')}
    <label className="ctrl">Requested outcome<select name="outcome"><option>Dismiss case</option><option>Extend deadline</option><option>Reduce or waive fine</option><option>Request a visit</option></select></label>
    <small>Supporting evidence · optional</small><Evidence photos={photos} onChange={setPhotos}/>
   </>,v=>save('Appeal filed',x=>x.appeals.push({id:uid('APL'),date:now(),status:'Pending',hold:db.holdAppeals!==false,...v,photos,decision:''}),v.reason))
  case 'info':return submit('Provide more information','Send response',<>
   <div className="quiet">{a.decision}</div>{area('Additional information')}
   <Evidence photos={photos} onChange={setPhotos}/>
  </>,v=>save('Appeal information supplied',x=>{const ap=appeal(x);ap.explanation+='\n'+v.reason;ap.photos.push(...photos);ap.status='Pending'},v.reason))
  case 'appealReview':return submit('Review appeal','Record decision',<>
   <div className="quiet packed"><b>{a.reason} · {a.outcome}</b><p>{a.explanation}</p>
    <div className="twocol">{a.photos.map((src,i)=><img key={i} alt="Appeal evidence" style={{width:'100%'}} src={src}/>)}</div>
   </div>
   <label className="ctrl">Decision<select value={decision} onChange={e=>{vote(e.target.value);adjust(false)}}>
    <option>Request information</option><option>Approved</option><option>Partially upheld</option><option>Rejected</option>
   </select></label>
   {decision==='Approved'&&<p>Approval resolves the physical case. Any fine remains unless you explicitly waive it.</p>}
   {decision==='Partially upheld'&&<label className="ctrl">Revised deadline<input type="date" required min={today()} defaultValue={plusDays(r.days)} name="due"/></label>}
   {['Approved','Partially upheld'].includes(decision)&&balance(c)>0&&<>
    <label className="lineup"><input style={{width:'auto'}} type="checkbox" checked={waive} onChange={e=>adjust(e.target.checked)}/>Waive some or all of {money(balance(c))}</label>{waive&&amountField}
   </>}
   {area('Explanation and next steps for the resident')}
   </>,v=>save('Appeal decision recorded',x=>{
     const ap=appeal(x)
     ap.status=decision==='Request information'?'Information requested':decision
     ap.decision=v.reason;ap.decidedAt=now()
     if(decision==='Approved'){x.status='Resolved';x.resolvedAt=now();x.resolution=v.reason}
     if(v.due)x.due=v.due
     if(waive)x.transactions.push(transaction('Waiver',v.reason))
    },decision+' · '+v.reason),waive&&!amount)
  case 'fine':return submit('Assess fine','Approve assessment',<>
   <p>Suggested by {r.id} · {money(r.fine)}. This assessment requires your approval and creates a simulated balance.</p>
   {amountField}
   <label className="ctrl">Payment due date (UTC)<input type="date" min={today()} defaultValue={plusDays(14)} name="due" required/></label>
   {area('Assessment reason','reason','Assessment reviewed under '+r.id+'.')}
  </>,v=>save('Fine assessed',x=>{x.fine=amount;x.fineDue=v.due;x.fineDate=now();x.fineReason=v.reason},money(amount)+' · '+v.reason),!amount)
  case 'pay':case 'waive':{
   const pay=key==='pay'
   return submit(pay?'Simulated payment':'Adjust or waive fine',pay?'Confirm simulated payment':'Approve waiver',<>
    <p>Available balance · <b>{money(balance(c))}</b></p>
    {amountField}
    <p>Remaining after {pay?'payment':'waiver'} · <b>{money(balance(c)-amount)}</b></p>
    {pay?<p>Simulation only. No card details are needed and no funds move. The physical case stays unchanged.</p>:area('Reason for reduction or waiver')}
   </>,v=>save(pay?'Simulated payment recorded':'Fine waiver recorded',x=>x.transactions.push(transaction(pay?'Payment':'Waiver',v.reason||'Simulated payment')),money(amount)+(v.reason?' · '+v.reason:'')),!amount)
  }
 }
}

function Compare({c,open,view=true}){
 const last=c.corrections.at(-1)
 const series=(images,label,when)=><div className="packed">
  <span className="label">{label}</span>
  {images.length?images.map((src,i)=>view?<button key={i} className="photo" onClick={()=>open('photo',src)} aria-label={'Enlarge '+label+' evidence '+(i+1)}>
   <img src={src} alt={label+' evidence '+(i+1)}/>
  </button>:<img src={src} key={i} style={{width:'100%',borderRadius:10}} alt={label+' evidence '+(i+1)}/>):<p className="quiet">No photo attached</p>}
  <small>{date(when,true)} UTC</small>
 </div>
 return <>
  <div className={last?'twocol':'packed'}>{series(c.photos,'Before',c.date)}{last&&series(last.photos,'After',last.date)}</div>
  {last&&<div className="quiet packed"><strong>Resident response</strong>{last.notes||'Correction evidence provided.'}{last.feedback&&<p><b>Requested work</b> · {last.feedback}</p>}</div>}
  {view&&c.corrections.length>1&&<details><summary>Earlier submissions ({c.corrections.length-1})</summary>{c.corrections.slice(0,-1).map((x,i)=><div className="lined packed" key={i}>{series(x.photos,'After',x.date)}<p>{x.notes}</p><p>{x.feedback}</p></div>)}</details>}
 </>
}
function Compliance({db,p,resident}){
 const eligibleProps=db.properties.filter(x=>!x.archived)
 const compliant=prop=>!db.cases.some(c=>c.pid===prop.id&&active(c)&&(!resident||visible(c)))
 const clean=eligibleProps.filter(compliant).length
 return <div className="lineup"><Badge>{p.archived?'Archived':compliant(p)?'Compliant':'Action required'}</Badge>
  {!resident&&<small>{clean} of {eligibleProps.length} properties compliant</small>}</div>
}

function Timeline({db,c,resident}){
 const events=db.events.filter(e=>e.record===c.id&&(!resident||residentUpdate(e))).sort((a,b)=>select(b.date,a.date))
 return <div className="pane stacked">
  <h2>Case history</h2>
  <div>{events.map(e=><div key={e.id} className="steps"><div className="packed">
   <b>{e.action}</b><small>{date(e.date,true)} UTC · {resident?e.role:e.actor}</small>
   {!resident&&e.reason&&<p className="muted">{e.reason}</p>}
  </div></div>)}
  {!events.length&&<p>Created {date(c.date,true)} UTC</p>}</div>
 </div>
}

function Next({ctx}){
 const {c,db,p,resident,r,go,open,guide,switchRole,path,q,showNotice,save}=ctx
 const allowedActions=allowed(c,resident,r)
 let prompt,step,cta
 if(resident){
  const unread=c.notices.filter(n=>!n.ack).at(-1)
  if(allowedActions.info){step='Review requested';prompt='Your reviewer needs more information.';cta=<Btn primary onClick={()=>open('info')}>Provide details</Btn>}
  else if(appeal(c)){step='Review pending';prompt=held(c)?'Your appeal is being reviewed. Enforcement is paused.':'Your appeal is being reviewed. Original deadlines still apply.'}
  else if(unread){step='3 of 4 · Resident';prompt='Open your notice and acknowledge receipt.';cta=<Btn primary icon={MailOpen} onClick={()=>showNotice(unread)}>Read & acknowledge</Btn>}
  else if(allowedActions.correct){step='3 of 4 · Resident';prompt='Submit an after photo to document the correction.';cta=<Btn primary icon={Camera} onClick={()=>open('correct')}>Submit correction</Btn>}
  else if(correction(c)){step='4 of 4 · Reviewer';prompt='Your correction was submitted. Switch roles to review it.';cta=<Btn primary icon={ShieldCheck} onClick={switchRole}>Review as administrator</Btn>}
 }else{
  if(appeal(c)){step='Appeal';prompt='A resident is waiting for an appeal decision.';cta=<Btn primary icon={Scale} onClick={()=>open('appealReview')}>Review appeal</Btn>}
  else if(c.status==='Pending Review'){step='2 of 4 · Administrator';prompt=allowedActions.confirm?'Review the observation and evidence before confirming the violation.':'This policy is disabled. Edit the case to choose an active rule.';cta=<>
   {allowedActions.confirm?<Btn primary icon={ShieldCheck} onClick={()=>open('confirm')}>Confirm case</Btn>:<Btn primary onClick={()=>open('edit')}>Edit case</Btn>}
   <Btn onClick={()=>open('reject')}>Reject finding</Btn></>}
  else if(c.status==='Confirmed'){step='2 of 4 · Administrator';prompt='Prepare a notice for '+p.resident+' and review it before issuing.';cta=<Btn primary icon={FileText} onClick={()=>open('notice')}>Create notice</Btn>}
  else if(actionable(c)){step='3 of 4 · Resident';prompt='View this case as '+p.resident+' to respond to the notice.';cta=<Btn primary icon={UserRound} onClick={switchRole}>Continue as {p.resident}</Btn>}
  else if(correction(c)){step='4 of 4 · Reviewer';prompt='Compare the original observation and the new photo.';cta=<>
    {c.status==='Correction Submitted'&&!guide&&<Btn onClick={()=>save('Review started',x=>{x.status='Under Review'},'Submitted correction opened for review')}>Start review</Btn>}
    <Btn primary icon={CheckCircle2} onClick={()=>open('review')}>Approve correction</Btn><Btn onClick={()=>open('more')}>Request more work</Btn></>}
 }
 if(!prompt&&resolved(c)){step='Complete';prompt=c.resolution||'The case has been resolved.';cta=!resident&&<Btn icon={ArrowRight} onClick={()=>go('/dashboard')}>View dashboard</Btn>}
 if(!prompt&&c.status==='Rejected'){step='Review complete';prompt=c.resolution||'The finding was rejected.'}
 if(!prompt)return null
 const skip=()=>{const params=new URLSearchParams(q);params.delete('guide');go(path+'?'+params)}
 return <div className="tinted stacked">
  <div className="lineup spread">
   <div className="packed"><span className="label green">{guide?step:resolved(c)?'Resolution':'Next step'}</span><h3>{prompt}</h3></div>
   {guide&&<Btn link onClick={skip}>Skip guide</Btn>}
  </div>
  {cta&&<div className="lineup">{cta}</div>}
 </div>
}
function Notices({ctx}){
 const {c,resident,r,open,showNotice}=ctx
 const ok=allowed(c,resident,r).notice
 if(!ok&&!c.notices.length)return null
 return <div className="pane stacked">
  <div className="lineup spread"><h2>{resident?'Your notices':'Notices'}</h2>
   {ok&&<Btn icon={FileText} onClick={()=>open('notice')}>{c.notices.length?'New notice':'Prepare notice'}</Btn>}
  </div>
  {!c.notices.length?<p>No notice issued yet.</p>:c.notices.slice().reverse().map(n=><div className="lined packed" key={n.id}>
   <div className="lineup spread"><b>{n.type}</b><Badge>{n.ack?'Acknowledged':n.read?'Read':'Delivered'}</Badge></div>
   <small>{date(n.date,true)} UTC · {n.id}</small>
   <div className="lineup"><Btn link icon={ScrollText} onClick={()=>showNotice(n)}>Open notice</Btn></div>
  </div>)}
 </div>
}
function Finances({ctx}){
 const {c,resident,r,open}=ctx
 const ok=allowed(c,resident,r)
 if(!c.fine&&!ok.fine)return null
 return <div className="pane stacked">
  <div className="lineup spread"><h2>{resident?'Your balance':'Fine ledger'}</h2>{!!c.fine&&<Badge>{fineStatus(c)}</Badge>}</div>
  {c.fine?<><div className="packed">
   <div className="lineup spread"><strong className="raise">{money(balance(c))}</strong>{lateFine(c)&&<Badge>Overdue</Badge>}</div>
   <small>Outstanding · Due {date(c.fineDue)}</small>
   <div className="lined packed">
    {Object.entries({'Assessed':c.fine,Collected:total(c,'Payment'),Waived:total(c,'Waiver')}).map(([title,val])=><div className="lineup spread" key={title}><span>{title}</span><b>{money(val)}</b></div>)}
    {c.fineReason&&<small>{c.fineReason}</small>}
   </div>
  </div>
  {c.transactions.slice().reverse().map(t=><div className="lined packed" key={t.id}>
    <div className="lineup spread"><b>{t.type} · {money(t.amount)}</b><Btn link icon={Printer} onClick={()=>open('receipt',t)}>Receipt</Btn></div>
    <small>{date(t.date,true)} UTC · {t.reason}</small>
   </div>)}
   {ok.pay&&<Btn primary icon={Coins} onClick={()=>open('pay')}>Simulate payment</Btn>}
   {ok.waive&&<Btn onClick={()=>open('waive')}>Adjust or waive</Btn>}
   <small>Simulation only. Payment does not resolve the physical issue.</small></>:
   <><p>No fine assessed. Suggested amount under {r.id} is {money(r.fine)}.</p><Btn icon={Coins} onClick={()=>open('fine')}>Assess fine</Btn></>}
 </div>
}
function Appeals({ctx}){
 const {c,resident,r,open}=ctx
 const ok=allowed(c,resident,r)
 if(!c.appeals.length&&!ok.appeal)return null
 return <div className="pane stacked">
  <div className="lineup spread"><h2>Appeals</h2>
   {ok.appeal&&<Btn icon={Scale} onClick={()=>open('appeal')}>File appeal</Btn>}
  </div>
  {!c.appeals.length?<p>Disagree with the finding or need more time? Request a review.</p>:c.appeals.slice().reverse().map(a=><div className="lined packed" key={a.id}>
    <div className="lineup spread"><b>{a.reason}</b><Badge>{a.status}</Badge></div>
    <small>{date(a.date,true)} UTC · {a.id}</small>
    <p className="doc">{a.explanation}</p>
    <p>Requested outcome · {a.outcome}</p>
    <div className="twocol">{a.photos.map((src,i)=><button className="photo" key={i} onClick={()=>open('photo',src)}><img alt={'Supporting evidence '+(i+1)} src={src}/></button>)}</div>
    {a.decision&&<div className="quiet"><b>Reviewer response</b><p>{a.decision}</p></div>}
    {pending(a)&&(ok.appealReview||ok.info)&&<div className="lineup"><Btn onClick={()=>open(resident?'info':'appealReview')}>{resident?'Respond to request':'Open review'}</Btn></div>}
   </div>)}
 </div>
}
function Detail({db,c,p,resident,path,q,commit,go}){
 const guide=q.get('guide')==='1'
 const r=c.policy||lookup(db.rules,c.ruleId)
 const wanted=q.get('action')
 const [modal,setModal]=useState(()=>wanted?{key:wanted}:null)
 const [error,fail]=useState('')
 const busy=useRef(false)
 const page='/'+(resident?'resident':'violations')+'?id='+c.id+(guide?'&guide=1':'')
 function close(){setModal(null);if(wanted)go(page)}
 function open(key,item){setModal({key,item})}
 function switchRole(){go((resident?'/violations':'/resident')+'?id='+c.id+(guide?'&guide=1':''))}
 async function save(action,fn,reason='',keep=false){
  if(busy.current)return
  busy.current=true
  try{
   const result=await commit(action,c.id,d=>{
    const updated=lookup(d.cases,c.id)
    if(!updated||updated.status!==c.status||updated.transactions.length!==c.transactions.length||updated.notices.length!==c.notices.length||updated.appeals.length!==c.appeals.length)throw new Error('This case changed. Reopen it before trying again.')
    fn(updated)
    if(balance(updated)<0||!Number.isSafeInteger(balance(updated)))throw new Error('Invalid balance. Check the ledger and try again.')
   },reason)
   if(!keep&&result!==false)close()
   return result
  }catch(e){fail(e.message);return false}
  finally{busy.current=false}
 }
 async function showNotice(n,direct=false){
  if(resident&&n&&!n.read){
   const result=await save('Notice read',x=>{lookup(x.notices,n.id).read=now()},n.id,true)
   if(result===false)return
  }
  if(!direct)open('read',n)
 }
 const initialized=useRef(false)
 useEffect(()=>{
  if(!initialized.current&&wanted==='read'&&resident&&c.notices.length){
   initialized.current=true;showNotice(lookup(c.notices,q.get('notice'))||c.notices.at(-1),true)
  }
 },[])
 const ctx={db,c,p,resident,r,guide,go,path,q,modal,open,close,save,switchRole,showNotice}
 const ok=allowed(c,resident,r)
 return <div className="stacked">
  <div className="lineup spread">
   <Btn link icon={ArrowLeft} onClick={()=>go(resident?'/resident?pid='+p.id:'/violations')}>{resident?'My property':'All violations'}</Btn>
   <div className="lineup">
    {!resident&&ok.edit&&<Btn icon={Pencil} onClick={()=>open('edit')}>Edit case</Btn>}
    {!resident&&visible(c)&&<Btn icon={UserRound} onClick={switchRole}>View as resident</Btn>}
    {resident&&<Btn icon={ShieldCheck} onClick={switchRole}>Switch to administrator</Btn>}
   </div>
  </div>
  {error&&<p className="err" role="alert">{error}</p>}
  <div className="lineup spread">
   <div className="packed">
    <span className="label green">{resident?'Resident · '+p.resident:'Case'} · {c.id}</span>
    <h1>{p.address}</h1><Compliance db={db} p={p} resident={resident}/>
   </div>
   <Status c={c}/>
  </div>
  <Next ctx={ctx}/>
  <div className="cols">
   <div className="stacked">
    <div className="pane stacked">
     <div className="packed">
      <span className="label">{c.ruleId} · {c.priority} priority</span>
      <h2>{r.category}</h2>
      <p className="doc">{c.description}</p>
     </div>
     <Compare c={c} open={open}/>
     <div className="lined packed"><b>{resolved(c)?'Corrective action':'How to resolve this'}</b><p>{r.remedy}</p>
       <div className="lineup"><Clock3 size={15}/>{held(c)?'Enforcement paused · Original deadline':resolved(c)?'Original deadline':'Correction deadline'} · {date(c.due)}</div></div>
     <details><summary>{c.ruleId} · View policy</summary>
      <p>{r.description}</p><p>{r.days} days to correct · Suggested fine {money(r.fine)}</p><p>Repeat policy · {r.repeat}</p>
     </details>
     {!resident&&<div className="lined packed">
      <div className="lineup"><Btn link icon={Building2} onClick={()=>go('/properties?id='+p.id)}>{p.id} · {p.resident}</Btn>
       {c.inspectionId&&<Btn link icon={ClipboardCheck} onClick={()=>go('/inspections?id='+c.inspectionId)}>{c.inspectionId}</Btn>}
      </div>
      <p>Inspector · {c.inspector} <br/>Assigned officer · {c.officer||'Unassigned'}<br/>Detection · {c.source}</p>
      {c.notes&&<div className="quiet doc"><b>Internal notes</b><p>{c.notes}</p></div>}
      {c.escalation&&<p>Escalated · {c.escalation}</p>}
      <div className="lineup">
       {!p.archived&&<Btn icon={Calendar} onClick={()=>go('/inspections/new?pid='+p.id+'&schedule=1')}>Schedule reinspection</Btn>}
       {ok.escalate&&<Btn icon={Flag} onClick={()=>open('escalate')}>Escalate</Btn>}
       {ok.close&&<Btn icon={CheckCircle2} onClick={()=>open('close')}>Close case</Btn>}
      </div>
     </div>}
    </div>
    {!resident&&<Timeline db={db} c={c} resident={resident}/>}
   </div>
   <div className="stacked">
    <Notices ctx={ctx}/>
    <Finances ctx={ctx}/>
    <Appeals ctx={ctx}/>
    {resident&&<Timeline db={db} c={c} resident={resident}/>}
   </div>
  </div>
  {modal&&<ActionForm key={modal.key} ctx={ctx}/>}
 </div>
}
function Resident({db,p,go}){
 const mine=db.cases.filter(c=>c.pid===p.id&&visible(c)).sort((a,b)=>select(b.date,a.date))
 const inbox=mine.flatMap(c=>c.notices.map(n=>({...n,caseId:c.id}))).sort((a,b)=>select(b.date,a.date))
 const show=(c,action='')=>go('/resident?id='+c.id+(action?'&action='+action:''))
 return <div className="stacked">
  <div className="lineup spread">
   <div className="packed"><span className="label green">Resident portal · {p.resident}</span><h1>{p.address}</h1>
    <p>Greenhaven Estates · {p.id}</p>
   </div>
   <Compliance db={db} p={p} resident/>
  </div>
  <Metrics items={{'Active cases':mine.filter(active).length,'Unread notices':inbox.filter(n=>!n.read).length,'Balance':money(sum(mine,balance))}}/>
  {!mine.length?<div className="pane stacked">
    <CheckCircle2 size={32} color="#047857"/><h2>You’re all caught up</h2>
    <p>No notices, payments or responses are due. New notices and decisions will appear here.</p>
    <div className="lineup">{p.id==='P001'&&<Btn primary icon={ArrowRight} onClick={()=>go('/inspections/new?pid=P001&guide=1')}>Resolve a violation in 90 seconds</Btn>}
    <Btn onClick={()=>go('/features')}>Explore demo features</Btn></div>
   </div>:<div className="cols">
    <div className="pane stacked">
     <h2>Your cases</h2>
     {mine.map(c=><div className="lined stacked" key={c.id}>
      <div className="lineup spread"><b>{c.ruleId} · {(c.policy||lookup(db.rules,c.ruleId)).category}</b><Status c={c}/></div>
      <div className="packed"><small>{c.id} · {date(c.date)}</small><p>{c.description}</p>
       {active(c)&&<p>{held(c)?'Enforcement paused':'Correction due '+date(c.due)}</p>}{c.resolution&&<p>{c.resolution}</p>}
       {c.appeals.length>0&&<p>Appeal · {c.appeals.at(-1).status} {c.appeals.at(-1).decision}</p>}
       {c.fine>0&&<p>Balance · {money(balance(c))}</p>}</div>
      <div className="lineup">
       <Btn primary onClick={()=>show(c)}>View case</Btn>
       {actionable(c)&&!appeal(c)&&<Btn onClick={()=>show(c,'correct')}>Submit correction</Btn>}
       {allowed(c,true).appeal&&<Btn onClick={()=>show(c,'appeal')}>File appeal</Btn>}
       {allowed(c,true).pay&&<Btn onClick={()=>show(c,'pay')}>Simulate payment</Btn>}
      </div>
     </div>)}
    </div>
    <div className="pane stacked">
     <h2>Notice inbox</h2>
     {inbox.length?inbox.map(n=><div className="lined packed" key={n.id}>
      <div className="lineup spread"><b>{n.type}</b><Badge>{n.ack?'Acknowledged':n.read?'Read':'Unread'}</Badge></div>
      <small>{n.caseId} · {date(n.date)}</small>
      <div className="lineup"><Btn link icon={MailOpen} onClick={()=>go('/resident?id='+n.caseId+'&action=read&notice='+n.id)}>Open notice</Btn></div>
     </div>):<p>No notices yet.</p>}
    </div>
   </div>}
 </div>
}
export default function Cases(props){
 const {db,q,path,go}=props
 const resident=path==='/resident'
 const c=lookup(db.cases,q.get('id'))
 const p=lookup(db.properties,q.get('pid')||c?.pid||'P001')
 const key=path+'?'+q.toString()
 if(!p||(q.get('id')&&(!c||p.id!==c.pid||resident&&!visible(c)))){
  return <div className="cg"><div className="pane packed"><h2>Record unavailable</h2><p>This record has no entry in the current view.</p>
   <div className="lineup"><Btn onClick={()=>go(resident?'/resident':'/violations')}>{resident?'My property':'All violations'}</Btn></div></div></div>
 }
 return <div className="cg" key={key}>{c?<Detail {...props} c={c} p={p} resident={resident}/>:resident?<Resident {...props} p={p}/>:<Board {...props}/>}</div>
}
