export const stamp=(days=0)=>new Date(Date.now()+days*86400000).toISOString()
export const today=(days=0)=>stamp(days).slice(0,10)
export const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100)
export const active=(c:{status:string})=>['Confirmed','Notice Issued','Awaiting Correction','Correction Submitted','Under Review'].includes(c.status)
export const held=(c:{appeals:{hold:boolean,status:string}[]})=>c.appeals.some(a=>a.hold&&['Pending','Information requested'].includes(a.status))
export const balance=(c:{fine:number,transactions:{amount:number}[]})=>c.fine-c.transactions.reduce((a,t)=>a+t.amount,0)
export const overdue=(c:ReturnType<typeof seed>['cases'][number])=>active(c)&&!held(c)&&!!c.due&&c.due<today()&&!['Correction Submitted','Under Review'].includes(c.status)
export const caseId=(n:number)=>'CG-'+new Date().getFullYear()+'-'+String(n).padStart(4,'0')
const policies=[
 ['Vegetation','Keep sidewalks clear of overgrowth.','Trim vegetation away from the path.','Branches extend across the walkway.'],
 ['Waste Disposal','Waste must stay clear of access routes.','Remove the bags and boxes and keep the sidewalk clear.','Bags and cardboard boxes obstruct the sidewalk.'],
 ['Parking and Access','Keep access lanes clear.','Move the vehicle away from the marked lane.','A vehicle blocks the access lane.'],
 ['Exterior Maintenance','Maintain exterior finishes.','Repair the damaged surface.','The porch finish is peeling.'],
 ['Fence Condition','Fence panels must be secure.','Secure the loose panels.','Two fence panels are loose.'],
 ['Shared Access','Maintain shared paths.','Clear the shared path.','Outdoor furniture blocks a common path.'],
 ['Alterations','Submit plans for visible exterior alterations.','Provide the project plans for review.','A new porch extension needs a records check.']
]
export function seed(){
 const rules=policies.map(([category,description,remedy],i)=>({category,description,remedy,id:'CG-'+(101+i),days:[14,7,3,21,14,5,30][i],fine:[5000,10000,7500,8000,6000,10000,15000][i],repeat:'Schedule a follow-up visit',enabled:true}))
 const inspectors=['Avery Chen','Noah Reed','Mia Walker','Sam Parker']
 const properties=Array.from({length:40},(_,i)=>({id:'P'+String(i+1).padStart(3,'0'),address:(18+2*(i%10))+' '+['Willow Lane','Cedar Way','Oak Avenue','Lake Drive'][Math.floor(i/10)],resident:['Jordan','Morgan','Jules','Casey','Kai','Rae','Alex','Robin','Dev','Ivy'][i%10]+' '+['Lee','West','Stone','Bell'][Math.floor(i/10)],owner:'Greenhaven Homes '+(i+1),contact:'house'+(i+1)+'@greenhaven.example',type:['House','Townhouse','Condo'][i%3],block:String.fromCharCode(65+Math.floor(i/10)),unit:'',occupancy:'Occupied',notes:'',community:'Greenhaven Estates',archived:false}))
 const stages=['Pending Review','Notice Issued','Awaiting Correction','Correction Submitted','Notice Issued','Awaiting Correction','Confirmed','Pending Review','Notice Issued','Confirmed','Pending Review','Awaiting Correction','Correction Submitted','Notice Issued','Rejected','Resolved','Resolved','Resolved','Closed','Closed']
 const inspections=Array.from({length:32},(_,i)=>({id:'IN-'+(101+i),pid:properties[i===18?2:i+1].id,type:i%3?'Routine':'Follow-up',priority:i%5?'Normal':'High',date:stamp(i>=26?i-25:-(i<15?[1,3,16,5,7,6,2,1,10,2,2,15,7,10,5][i]:i*2)),status:i>=26?'Scheduled':'Completed',inspector:inspectors[i%4],photos:[0,1,2,3,4,5,6,12,15].includes(i)?['/before.webp']:[]}))
 const cases=stages.map((status,i)=>{
  const v=inspections[i], k=v.photos.length?1:i%7, rule=rules[k], id=caseId(i+1), paid=i===5||i===16, fine=paid||[2,4,11].includes(i)?10000:0
  const later=(n:number)=>new Date(Date.parse(v.date)+n*86400000).toISOString()
  const due=later(rule.days).slice(0,10), p=properties.find(p=>p.id===v.pid)!
  const resolvedAt=i>=15?later(6):''
  return {id,pid:v.pid,inspectionId:v.id,ruleId:rule.id,description:policies[k][3],priority:v.priority,inspector:v.inspector,officer:'Taylor Brooks',source:'Manual',date:v.date,due,status,photos:v.photos,resolvedAt,
   notices:['Pending Review','Confirmed','Rejected'].includes(status)?[]:[{id:'N-'+(101+i),date:later(1),type:'Formal violation',text:['Greenhaven Estates • Formal violation N-'+(101+i),later(1).slice(0,10)+' • '+id+' • '+p.address,'Dear '+p.resident+',',rule.id+' — '+rule.category,policies[k][3],v.photos.length?'See photo 1 from '+v.id:'Recorded on visit '+v.id,'Please help us by '+due+'. '+rule.remedy,'To appeal, open this case in your resident portal. Contact support@greenhaven.example.'].join('\n\n'),read:status!=='Notice Issued',ack:status!=='Notice Issued'}],
   corrections:status==='Correction Submitted'||i===15?[{date:later(3),photos:['/after.webp'],notes:'The path has been cleared.'}]:[],
   appeals:i===4?[{id:'AP-105',date:later(2),status:'Pending',hold:true,reason:'Additional time',explanation:'The collection was delayed by a storm.',outcome:'Extend the deadline',photos:[],decision:''}]:[],
   fine,fineDue:later(12).slice(0,10),transactions:paid?[{id:'TX-'+i,date:later(4),type:'Payment',amount:i===5?4000:10000,reason:'Simulated payment'}]:[]}
 })
 const events=cases.flatMap(c=>{
 const event=(date:string,role:string,action:string,from:string,to:string)=>({date,id:crypto.randomUUID(),record:c.id,actor:role==='Resident'?properties.find(p=>p.id===c.pid)!.resident:role==='Inspector'?c.inspector:c.officer,role,action,reason:'',from,to})
 return [event(c.date,'Inspector','Finding submitted','Draft','Pending Review'),...(!['Pending Review','Rejected'].includes(c.status)?[event(new Date(Date.parse(c.date)+3600000).toISOString(),'Administrator','Case confirmed','Pending Review','Confirmed')]:[]),...c.notices.map(n=>event(n.date,'Administrator','Notice issued','Confirmed','Notice Issued')),...c.corrections.map(x=>event(x.date,'Resident','Correction submitted','Awaiting Correction','Correction Submitted')),...c.appeals.map(x=>event(x.date,'Resident','Appeal filed',c.status,c.status)),...c.transactions.map(x=>event(x.date,'Resident','Payment recorded',c.status,c.status)),...(c.resolvedAt?[event(c.resolvedAt,'Administrator','Case resolved','Under Review','Resolved')]:[])]
 }).sort((a,b)=>b.date.localeCompare(a.date))
 return {properties,inspectors,inspections,rules,cases,events,holdAppeals:true,read:[] as string[],revision:crypto.randomUUID()}
}
