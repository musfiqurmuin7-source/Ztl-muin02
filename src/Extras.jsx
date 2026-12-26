import React,{useState} from 'react'
import {ArrowLeft,ArrowRight,ChevronRight,Database,FileText,Layers,Monitor,Printer,ScanLine,ShieldCheck,Users} from 'lucide-react'
import './extras.css'

const routes=[['/presentation','Presentation'],['/pitchdeck','Pitch deck'],['/architecture','Architecture'],['/data','Data'],['/security','Security'],['/features','Features'],['/demo','Launch demo']]
const slides=[
 ['01   /   The problem','A blocked sidewalk. A scattered paper trail.','An inspector photographs waste outside a home. The office needs to check a rule. The resident needs to know exactly what to fix. A lost photo or outdated email can turn a straightforward correction into a dispute.','Who needs this','HOAs, municipalities, housing authorities and property managers.','before'],
 ['02   /   The solution','One record, from inspection to resolution.','At Greenhaven Estates an inspector submits a concern at 18 Willow Lane. An administrator checks CG-102, then sends Jordan Lee a notice with evidence, a remedy and a deadline.','Try it','Switch roles without losing the case number. Jordan can acknowledge, appeal or upload a correction.','before'],
 ['03   /   Innovation','A second look, on the inspector’s device.','MobileNet compares image features with reference scenes and checks for familiar objects. A local worker processes the photo without sending it to a vision API.','Limits','Object recognition can miss context. Staff can reject a suggestion or request evidence. The model cannot authorize a notice or fine.','before'],
 ['04   /   Impact','A clear path is the outcome.','Jordan uploads a new photo. A reviewer compares both images and marks the case resolved. The property returns to compliance if it has no other confirmed cases.','Measure it','Track time to resolution, overdue cases and repeat violations. Pilot these measures against an existing process before claiming savings.','after'],
 ['05   /   Feasibility','A complete journey in one browser.','Vercel serves a React app and bundled model files. IndexedDB saves inspections, cases and photos together. A revision check helps prevent competing updates from separate tabs.','Pilot boundary','Local demo only. Roles are simulated, notices stay in the app and no money changes hands.','after'],
 ['06   /   Roadmap','From a demo to a community pilot.','Start with one community and a small review team. Validate policy templates, appeal windows, accessibility and model errors before expanding.','Before real records','Move privileged actions to a server. Add verified identities, community-scoped database policies, private evidence storage, retention controls and monitored backups.','after']
]

function Deck(){
 const [step,move]=useState(0)
 return <>
 <div className="spread"><h1>CivicGuard AI pitch deck</h1><button className="secondary" onClick={()=>window.print()}><Printer size={16}/>Print deck</button></div>
 <div aria-live="polite">{slides.map(([label,title,body,note,detail,photo],i)=><article key={i} className={'ex-slide '+(i===step?'':'ex-hide')}>
 <div><small>{label}</small><h2>{title}</h2><p>{body}</p><strong>{note}</strong><p>{detail}</p></div>
 <img src={'/'+photo+'.webp'} alt={photo==='before'?'Waste blocking access':'Access restored'}/></article>)}</div>
 <div className="spread ex-controls"><button className="secondary" disabled={!step} onClick={()=>move(step-1)}><ArrowLeft size={16}/> Back</button>
 <b>{step+1} / {slides.length}</b>
 {step<slides.length-1?<button onClick={()=>move(step+1)}>Next <ArrowRight size={16}/></button>:<a className="btn" href="/demo">Try demo</a>}</div>
 </>
}
function Rows({items}){
 return items.map(([Icon,title,detail,link])=><a className="ex-row" href={link} key={title}>
 <Icon size={23}/><div><h3>{title}</h3>{detail}</div><ChevronRight size={17}/></a>)
}
function Presentation(){
 return <>
 <div className="ex-cover"><small>Greenhaven Estates • Project presentation</small><h1>Property compliance, intelligently simplified.</h1>
 <p>Smarter inspections. Fairer enforcement. Better communities.</p>
 <div className="row"><a className="btn" href="/demo">Launch demo <ArrowRight size={17}/></a><a className="btn secondary" href="/pitchdeck">Pitch deck</a></div></div>
 <h2>Resolve a violation in 90 seconds</h2>
 <p>HOAs, municipalities and property managers often split evidence, notices and responses across different systems. Follow one case through the people who can resolve it.</p>
 <div className="ex-pair">{['before','after'].map((name,i)=><figure key={name}><img src={'/'+name+'.webp'} alt={i?'Cleared path':'Bags across the sidewalk'}/><figcaption>{i?'After • Jordan’s correction':'Before • 18 Willow Lane'}</figcaption></figure>)}</div>
 <Rows items={[
 [ScanLine,'Inspector','Capture a concern and review an on-device suggestion against CG-102. Submit it for review.','/ai-detection'],
 [FileText,'Administrator','Confirm a finding and send a dated notice. Enforcement decisions stay with people.','/notices'],
 [Users,'Resident','Acknowledge the notice, appeal or submit a correction. A reviewer can compare the evidence and resolve the case.','/resident'],
 [Layers,'Measuring impact','Monitor overdue cases, repeat violations, balances and time to resolution. Compare with baseline figures in a future pilot.','/reports'],
 [Database,'Scaling the pilot','The browser demo runs without a paid inference service. Real deployment needs authenticated roles, server validation and secure shared storage.','/architecture']
 ]}/>
 </>
}
function Architecture(){
 return <>
 <small>Technical architecture</small><h1>Inside the browser demo</h1>
 <p>The static application and vision model load from the same origin. The user’s browser runs the workflow, processes photos and saves the demo.</p>
 <div className="ex-flow">{['Vercel static files','React + Vite','Business rules','IndexedDB'].map((label,i)=><React.Fragment key={label}>{i>0&&<ArrowRight size={17}/>}<b>{label}</b></React.Fragment>)}</div>
 <Rows items={[
 [Monitor,'Application','React views use shared workspace records. Direct links load the same app through a Vercel rewrite. Roles let a judge explore each perspective.','/demo'],
 [ScanLine,'On-device vision','TensorFlow.js runs MobileNet in a worker. It compares the full image with reference embeddings and classifies crops. It cannot determine legal compliance. Manual review remains available.','/ai-detection'],
 [ShieldCheck,'Business rules','An inspector can send a concern for human review. Staff confirm cases and issue notices. Deadlines use UTC. Alerts refresh when the workspace loads or changes.','/notifications'],
 [Database,'Persistence','A browser transaction updates the workspace with a new revision. Views derive balances, status and compliance from stored records.','/data'],
 [Layers,'Production path','A multi-community service would need server-validated commands, authenticated memberships, scoped policies, private object storage and scheduled jobs.','/security']
 ]}/>
 </>
}
function Data({db}){
 const count=field=>db.cases.reduce((n,c)=>n+c[field].length,0)
 return <>
 <small>Data &amp; governance</small><h1>One local workspace</h1>
 <p>These counts come from your current demo. Records use IDs to link actions across roles. The browser stores one workspace object in IndexedDB.</p>
 <Rows items={[
 [Users,db.properties.length+' property records','Address, fictional resident, owner, contact, occupancy and archive status. Inspections and cases reference the property ID.','/properties'],
 [ScanLine,db.inspections.length+' inspections','Visit date, inspector, checklist, photos and reviewed suggestions. Uploaded images are re-encoded for browser storage.','/inspections'],
 [Layers,db.rules.length+' community rules','Each rule specifies a category, correction window, suggested fine and remedy. Issued notice text preserves the terms sent.','/settings/rules'],
 [FileText,db.cases.length+' cases','Each case links to a property, inspection and rule. Cases contain '+count('notices')+' notices, '+count('corrections')+' correction submissions and '+count('appeals')+' appeals.','/violations'],
 [Database,count('transactions')+' ledger entries','Integer cents keep calculations exact. Assessed amounts minus payments and waivers give the outstanding balance.','/fines'],
 [ShieldCheck,db.events.length+' history events','Actions carry a record ID, actor, role, timestamp and transition details. Browser data can be changed or cleared.','/audit']
 ]}/>
 <h2>Retention &amp; access</h2><p>Use fictional information only. Anyone with this browser profile can switch roles. Records persist until reset, browser eviction or site-data deletion. A reset replaces the local workspace. Exported files remain on the device.</p>
 </>
}
export default function Extras({path,db}){
 return <section className="ex-pages">
 {path==='/pitchdeck'?<Deck/>:path==='/architecture'?<Architecture/>:path==='/data'?<Data db={db}/>:<Presentation/>}
 <div className="ex-links">{routes.filter(([href])=>path!==href).map(([href,name])=><a key={href} href={href}>{name}</a>)}</div>
 </section>
}
