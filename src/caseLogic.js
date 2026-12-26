import {balance,held,active,money,today} from './model'

export const now=()=>new Date().toISOString()
export const date=(iso,withTime=false)=>iso?new Date(iso).toLocaleString('en-US',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric',...(withTime?{hour:'numeric',minute:'2-digit'}:{})}):'—'
export const plusDays=(days,from=today())=>new Date(+new Date(from)+86400000*Number(days)).toISOString().slice(0,10)
export const uid=prefix=>prefix+'-'+crypto.randomUUID().slice(0,8).toUpperCase()
export const sum=(arr,calc)=>arr.reduce((n,item)=>n+calc(item),0)
export const total=(c,type)=>sum(c.transactions.filter(t=>t.type===type),t=>t.amount)
export const pending=a=>a && ['Pending','Information requested'].includes(a.status)
export const appeal=c=>c.appeals.find(pending)
export const correction=c=>['Correction Submitted','Under Review'].includes(c.status)
export const resolved=c=>['Resolved','Closed'].includes(c.status)
export const actionable=c=>['Notice Issued','Awaiting Correction'].includes(c.status)
export const eligible=c=>active(c)&&!held(c)&&!correction(c)
export const visible=c=>!['Rejected','Pending Review','Draft'].includes(c.status)&&(!!c.notices.length||c.fine>0)
export const lateFine=c=>balance(c)>0&&!held(c)&&c.fineDue<today()
export const fineStatus=c=>!c.fine?'No fine':!balance(c)?total(c,'Waiver')>0?'Waived':'Paid':held(c)?'On hold':total(c,'Payment')>0?'Partially paid':'Pending'
export const templates=c=>resolved(c)?['Resolution',...(c.fine?['Fine assessment']:[])]:['Formal violation','Courtesy',...(c.notices.length?['Reminder']:[]),...(c.due&&c.due<today()?['Overdue']:[]),...(c.fine?['Fine assessment']:[])]
export function parseAmount(value,max=1e8){
  const str=String(value).trim()
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(str))return 0
  const amount=Math.round(Number(str)*100)
  return amount>0&&amount<=max?amount:0
}
export function issueText(c,p,r,type,ref) {
  const settled=type==='Resolution'
  return [
    'Greenhaven Estates  /  '+type+' notice',
    'Reference '+ref+'    •    '+date(today())+' UTC',
    'Case '+c.id+'    •    '+p.address,
    '',
    'Dear '+(p.resident||'Resident')+',',
    '',
    settled?'Thank you for addressing the condition below. Our team has marked the physical issue resolved.':'We would appreciate your help addressing the condition below. Please contact us if you have questions or need support.',
    '',
    'Rule '+r.id+' — '+r.category,
    r.description,
    'Observed condition — '+c.description,
    'Evidence — '+(c.photos.length?c.photos.map((_,i)=>(c.inspectionId||c.id)+' / photo '+(i+1)).join(', '):'Written observation'),
    'Corrective action — '+r.remedy,
    'Correction deadline — '+date(c.due),
    'Policy window — '+r.days+' days. Repeat policy — '+r.repeat,
    c.fine?'Approved assessment — '+money(c.fine)+' • Balance '+money(balance(c))+' due '+date(c.fineDue)+'.':'No fine has been assessed.',
    '',
    settled?'You can view the decision in your resident portal. Please contact us to discuss any remaining balance.':'To respond, open this case in the resident portal and submit a correction or select File appeal with your explanation. A community reviewer will respond in the portal.',
    '',
    'Greenhaven Estates • Community office',
    'support@greenhaven.example'
  ].join('\n')
}

export function receiptText(c,p,t){
 return ['Greenhaven Estates  /  '+t.type+' receipt','Simulation only • No funds transferred','',p.resident+'   •   '+p.address,
 'Case '+c.id, 'Reference '+t.id, 'Recorded '+date(t.date,true)+' UTC', 'Amount '+money(t.amount),
 'Remaining at transaction '+money(c.fine-sum(c.transactions.slice(0,c.transactions.indexOf(t)+1),x=>x.amount)),t.reason||'', '', 'Thank you. This receipt does not change the status of the physical issue.'].join('\n')
}

// A resident sees only public milestones for the linked property, never staff notes.
const sharedMilestones = new Set([
  'Notice issued','Notice read','Notice acknowledged','Correction submitted','Review started',
  'Correction approved','More work requested','Case closed','Case resolved',
  'Appeal filed','Appeal information supplied','Appeal decision recorded',
  'Fine assessed','Fine waiver recorded','Simulated payment recorded','Payment recorded'
])
export const residentUpdate = event => sharedMilestones.has(event.action)
