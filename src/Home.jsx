import React,{useState} from 'react'
import {ArrowRight, ArrowUpRight, BadgeCheck, Camera, ChevronDown, CircleCheck, ClipboardCheck, FileText, House, Landmark, LayoutGrid, LockKeyhole, MapPin, Menu, Monitor, ScanLine, ShieldCheck, TriangleAlert, Users, X} from 'lucide-react'
import './home.css'
import {seed} from './model'

const steps=[
 [Camera,'Inspect','Capture evidence and record a checklist on site.','/inspections/new'],
 [ScanLine,'Analyze','Review a potential issue against the community’s rules.','/ai-detection'],
 [FileText,'Notify','Confirm the finding and send a notice with a clear remedy.','/notices'],
 [CircleCheck,'Resolve','Compare the correction to the original evidence and record a decision.','/violations']
]
const roles=[
 [ClipboardCheck,'Inspector','Plan a visit, record observations and submit a finding for review.','/inspections'],
 [Landmark,'Administrator','Manage policies, review evidence and track open cases.','/dashboard'],
 [House,'Resident','Read a notice, submit a correction or ask for a second look.','/resident']
]
const facts=[
 [Monitor,'Your demo workspace','This public demo uses fictional records saved in IndexedDB in this browser. Other people using the same browser profile can see your changes. Clearing site data or resetting the demo removes them.'],
 [Users,'Role switching','The role switcher is a way to explore the product. Anyone with access to this browser can switch roles and inspect its data. The demo has no identity checks or secure access boundaries.'],
 [Camera,'Photo privacy','Use the supplied examples or non-sensitive test images only. Avoid people, license plates, addresses and other identifying details. The demo stores evidence in your browser.'],
 [ShieldCheck,'Human review','An inspector reviews a potential concern. An administrator decides whether to confirm a case, issue a notice or assess a fine. A suggestion alone cannot trigger enforcement.'],
 [LockKeyhole,'Demo limits','Notices stay in the demo inbox and payments are simulated. History is editable through browser storage. Real use would require verified identities, server-enforced permissions, secure storage and a retention policy.']
]
const questions=[
 ['Who is CivicGuard AI for?','Homeowners associations, municipalities, housing authorities and property managers can explore a shared process for inspections, resident communication and corrections.'],
 ['Do I need an account?','No. Launch the demo and pick a role. Switch roles to see the same case from each perspective.'],
 ['Can AI issue a fine?','No. Staff review evidence and apply community policy. An administrator must explicitly approve a fine.'],
 ['Can a resident dispute a finding?','Yes. A resident can open an eligible case, submit an appeal with supporting evidence and track the decision.'],
 ['How do I start over?','Open Features and confirm the demo reset. This replaces your local changes and photos with fresh sample records.']
]
function Brand(){return <a className="cg-brand" href="/"><img width="35" height="39" src="/icon.svg" alt=""/>CivicGuard<span>AI</span></a>}
function Launch({short=false}){return <a href="/demo" className="cg-btn">{short?'Launch Demo':'Launch Interactive Demo'} <ArrowRight size={18}/></a>}
function Header(){
 const [open,setOpen]=useState(false)
 return <header onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}><div className="cg-wrap cg-bar">
 <Brand/><nav id="cg-nav" className={open?'cg-open':''} onClick={()=>setOpen(false)}><a href="/#product">Product</a><a href="/#how">How It Works</a><a href="/features">Features</a><a href="/security">Security</a></nav>
 <Launch short/><button className="cg-menu" aria-label="Toggle navigation" aria-controls="cg-nav" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
 </div></header>
}
function Evidence(){
 const [after,change]=useState(false)
 return <figure className="cg-evidence">
 <div className="cg-photo"><img src={after?'/after.webp':'/before.webp'} alt={after?'The cleared access area at 18 Willow Lane':'Waste blocking access at 18 Willow Lane'}/>
 <div className="cg-switch">{['Before','After'].map((v,i)=><button key={v} aria-pressed={after===!!i} onClick={()=>change(!!i)}>{v}</button>)}</div>
 <div className="cg-loc"><MapPin size={18}/>18 Willow Lane</div>
 </div>
 <figcaption aria-live="polite"><div className={'cg-status '+(after?'':'cg-caution')}>{after?<CircleCheck/>:<TriangleAlert/>}</div>
 <div><small>EXAMPLE FINDING</small><strong>{after?'Access cleared':'Waste blocking access'}</strong></div>
 <span>CG-102</span></figcaption>
 </figure>
}
function Preview(){
 const [sample]=useState(seed)
 const [step,select]=useState(0)
 const c=sample.cases.find(c=>c.resolvedAt&&c.photos.length&&c.corrections[0]?.photos.length&&c.notices.length)
 if(!c)return null
 const rule=sample.rules.find(r=>r.id===c.ruleId)
 const property=sample.properties.find(p=>p.id===c.pid)
 const note=c.notices[0]
 const fix=c.corrections[0]
 const [title,detail,source,url]=[
  [property.address,c.description,c.inspector+' • '+c.inspectionId,'/inspections?id='+c.inspectionId],
  [rule.category,rule.description+' '+rule.remedy,c.ruleId+' • '+c.source+' review','/ai-detection'],
  [note.type+' notice',note.text.split('\n\n').slice(1,5).join(' '),note.id+' • '+note.date.slice(0,10),'/violations?id='+c.id],
  ['Resolved',fix.notes,'Correction submitted • '+fix.date.slice(0,10),'/violations?id='+c.id]
 ][step]
 return <><div className="cg-steps">{steps.map(([Icon,label,body],i)=><button key={label} aria-pressed={step===i} onClick={()=>select(i)}><div><Icon/>0{i+1}</div><h3>{label}</h3>{body}</button>)}</div>
 <div className="cg-preview" aria-live="polite">
 <img loading="lazy" src={step===3?fix.photos[0]:c.photos[0]} alt={step===3?'Cleared path':'Bags on the sidewalk'}/>
 <div><small>DEMO CASE • {c.id}</small><h3>{title}</h3><p>{detail}</p><div>{source}</div><a className="cg-link" href={url}>{['Open inspection','Try visual analysis','View case','View case'][step]} <ArrowUpRight size={16}/></a></div>
 </div></>
}
function Landing(){return <>
 <section id="product" className="cg-hero"><div className="cg-wrap cg-grid">
 <div className="cg-copy">
 <div className="cg-eyebrow"><ShieldCheck size={17}/>AI-assisted property governance</div>
 <h1>Property compliance, <em>intelligently <br/>simplified.</em></h1>
 <p>Inspect a property, document a concern and help residents resolve it in one shared case history.</p>
 <div className="cg-buttons"><Launch/><a href="/features" className="cg-btn cg-plain"><LayoutGrid size={17}/> Explore Features</a></div>
 <div className="cg-free"><CircleCheck size={16}/> No sign-up required <i/> Fictional demo data</div>
 </div><Evidence/>
 </div></section>
 <section className="cg-section cg-wrap" id="how">
 <small>HOW IT WORKS</small><h2>One case. Four clear steps.</h2>
 <p>Scattered photos, emails and spreadsheets make it easy to miss a deadline. Keep everyone working from the same record.</p>
 <Preview/>
 <a className="cg-link" href="/demo">Resolve a violation in 90 seconds <ArrowRight size={17}/></a>
 </section>
 <section className="cg-tint"><div className="cg-section cg-wrap"><small>GREENHAVEN ESTATES</small><h2>Try each side of the case.</h2>
 <div className="cg-roles">{roles.map(([Icon,title,detail,url])=><a href={url} key={title}><Icon/><h3>{title}<ArrowRight size={18}/></h3>{detail}</a>)}</div></div></section>
 <section className="cg-section cg-wrap cg-faq"><div><BadgeCheck size={38}/><h2>People make the decisions.</h2><p>Every finding needs human review. Explore the process with fictional data and photos stored in your browser.</p><a className="cg-link" href="/security">Privacy &amp; safeguards <ArrowRight size={17}/></a></div>
 <div>{questions.map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={18}/></summary>{a}</details>)}</div>
 </section>
 <section className="cg-end"><h2>Smarter inspections. Fairer enforcement. Better communities.</h2><Launch/></section>
 </>}
export default function Home({security=false}){
 return <div className="cg-public"><Header/>{security?<section className="cg-wrap cg-section cg-security"><small>SECURITY &amp; PRIVACY</small><h1>Inside the public demo</h1><p>Please use fictional data only.</p>{facts.map(([Icon,title,detail])=><article key={title}><Icon/><div><h3>{title}</h3>{detail}</div></article>)}<Launch/></section>:<Landing/>}
 <footer className="cg-wrap cg-bar"><Brand/><a href="/presentation">Presentation</a><a href="/features">Features</a><a href="/security">Security</a><a href="/demo">Launch Demo</a></footer></div>
}
