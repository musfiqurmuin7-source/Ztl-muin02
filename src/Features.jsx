import React,{useState} from 'react'
import {ArrowUpRight,RotateCcw} from 'lucide-react'
import {caseId,seed} from './model'
const A='Administrator',R='Resident',I='Inspector'
export const claims=[
 ['Share a case across roles',A,2,'','Switch role to Resident using the top menu.','The same case and address open with resident actions.'],
 ['Register and edit property',A,'/properties?new=1','New address','Enter a unique address and resident, register, then edit the owner and save.','The property page retains the new owner after reload.'],
 ['Resume fieldwork',I,'/inspections/new','New inspection','Next → set Waste to Potential Violation → Save draft. Reload and resume.','The checklist keeps the waste flag.'],
 ['Document a finding',I,'/inspections/new?pid=P001&guide=1','18 Willow Lane','Choose Blocked access, enlarge the preview, close it, then Review → Submit for review.','One pending case links to the recorded photo.'],
 ['Finish a clean inspection',I,'/inspections/new?pid=P015','New routine visit','Next → Pass remaining → Next → Review → Complete inspection.','The visit shows Completed without a case.'],
 ['Analyze evidence locally',I,'/ai-detection','Bundled images','Select Blocked access → Analyze Evidence. Repeat in a new analysis with Cleared area.','MobileNet compares image features on device. It flags possible waste for the first and no apparent issue for the second.'],
 ['Confirm a pending finding',A,1,'confirm','Check the reason and choose Confirm violation.','Status changes to Confirmed with a policy deadline.'],
 ['Update a policy',A,'/settings/rules?id=CG-101','CG-101','Change the correction window to 12 days and save.','The rules list shows 12 days for Vegetation.'],
 ['Draft and issue a notice',A,7,'notice','Edit the message, preview it and issue the notice.','The dated copy appears under Notices and the resident can read it.'],
 ['Print and acknowledge',R,2,'read','Use Print / Save as PDF, close print preview, then acknowledge.','The notice is acknowledged and the case awaits correction.'],
 ['Send a correction',R,3,'correct','Choose Cleared area and submit the correction.','The case shows Correction Submitted with the new photo.'],
 ['Compare and resolve',A,4,'review','Compare both photos and choose Approve & resolve.','The case resolves and the property returns to compliance.'],
 ['Appeal a finding',R,9,'appeal','Describe why you disagree and submit the appeal.','The appeal is pending. Default settings pause enforcement.'],
 ['Decide an appeal',A,5,'appealReview','Select Partially upheld, add an explanation and record the decision.','The resident can see the explanation and revised deadline.'],
 ['Assess a fine',A,10,'fine','Enter 100 dollars and approve the assessment.','A $100 simulated balance appears on the case.'],
 ['Make a partial payment',R,6,'pay','Pay $20 of the $60 balance, then open the latest receipt.','The ledger shows $40 remaining and the physical case stays active.'],
 ['Check deadlines',A,'/notifications','Greenhaven Estates','Run Compliance Checks twice, then mark all read.','Overdue alerts do not multiply and the bell count reaches zero.'],
 ['Search linked records',A,'/audit','20 Willow Lane','Search P002 in the top bar. Open the property result.','The property timeline shows dated activity for the linked case.'],
 ['Inspect compliance',A,'/dashboard','Greenhaven Estates','Open the Compliance metric.','The filtered registry contains only eligible properties with no confirmed active cases.'],
 ['Export a filtered report',A,'/reports','20 Willow Lane','Select Last 7 days and 20 Willow Lane, then Export CSV.','The download contains the matching case and visit for that address.']
]
export default function Features({db,commit}){
 const [text,set]=useState(''),[role,choose]=useState('')
 const sample=seed()
 return <><div className="spread"><div><span className="badge">Zero to Launch · {claims.length} features</span><h1 style={{marginTop:14}}>Feature registry</h1></div><a href="/demo" className="btn">Launch demo <ArrowUpRight size={17}/></a></div>
 <p className="muted">Open any test directly. This fictional workspace persists in IndexedDB in this browser. MobileNet runs locally, with human review before enforcement. Payments are simulated.</p>
 <div className="panel row"><input style={{flex:'1 1 230px'}} aria-label="Search features" type="search" placeholder="Search by number, action or record" onChange={e=>set(e.target.value)}/><select aria-label="Filter by role" style={{width:'auto'}} onChange={e=>choose(e.target.value)}><option value="">All roles</option>{[A,I,R].map(x=><option key={x}>{x}</option>)}</select></div>
 <div className="grid" style={{gridTemplateColumns:'repeat(auto-fill,minmax(min(100%,325px),1fr))'}}>{claims.map(([title,r,target,action,steps,result],i)=>{
 const num=String(i+1).padStart(2,'0'),isCase=typeof target==='number',id=isCase?caseId(target):'',url=isCase?(r===A?'/violations':'/resident')+'?id='+id+(action?'&action='+action:''):target
 const label=isCase?id+' · '+sample.properties[target].address:action
 if(role&&r!==role||![num,i+1,title,label,r,steps,result].join(' ').toLowerCase().includes(text.replace('#','').trim().toLowerCase()))return null
 function fresh(){
 const original=sample.cases[target-1],inspection=sample.inspections[target-1],newId=caseId(db.cases.length+1),inspectionId='IN-'+crypto.randomUUID().slice(0,8)
 commit('Sample case added',newId,d=>{
 d.inspections.unshift({...inspection,id:inspectionId})
 d.cases.unshift({...original,id:newId,inspectionId,notices:original.notices.map(n=>({...n,id:'N-'+newId,text:n.text.replaceAll(id,newId).replaceAll(inspection.id,inspectionId).replaceAll(n.id,'N-'+newId)})),transactions:original.transactions.map(t=>({...t,id:'TX-'+newId})),appeals:original.appeals.map(a=>({...a,id:'AP-'+newId}))})
 },'Fresh test record',url.replace(id,newId))
 }
 return <article key={num} className="panel" style={{display:'flex',flexDirection:'column',gap:12,margin:0}}><div className="spread"><b style={{color:'#047857',fontSize:19}}>#{num}</b><span className="badge">{r}</span></div><h2 style={{margin:0}}>{title}</h2><b className="muted">{label}</b><div>{steps}</div><p className="muted" style={{flex:1}}><strong>Expected</strong> · {result}</p><div className="row"><a href={url} className="btn">Try Feature <ArrowUpRight size={16}/></a>{isCase&&db.events.some(e=>e.record===id&&e.reason)&&<button className="secondary" onClick={fresh}>Fresh example</button>}</div></article>
 })}</div><p style={{marginTop:25}}><a href="/architecture">Architecture</a> · <a href="/security">Security</a> · <a href="/presentation">Presentation</a> · <a href="/source">Public source</a></p></>
}
