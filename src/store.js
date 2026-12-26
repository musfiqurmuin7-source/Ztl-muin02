import {residentUpdate} from './caseLogic'
import {update} from 'idb-keyval'
import {seed,stamp,active,overdue,today,held} from './model'
const KEY='civicguard-1'
export function write(current,mutate){
 let result
 return update(KEY,stored=>{
  if(current&&stored?.revision!==current.revision)throw Error('Another tab changed this demo. Refresh to load its changes.')
  result=mutate(stored||seed())
  if(current)result.revision=crypto.randomUUID()
  return result
 }).then(()=>result)
}
export function record(db,id){
 return [...db.cases,...db.properties,...db.inspections,...db.rules].find(x=>x.id===id)
}
export function state(r){
 return r?.status||(!r?'':r.address?(r.archived?'Archived':r.address):r.enabled?'Enabled':'Disabled')
}
export function destination(db,id){
 if(db.cases.some(c=>c.id===id))return '/violations?id='+id
 if(db.properties.some(p=>p.id===id))return '/properties?id='+id
 if(db.inspections.some(p=>p.id===id))return '/inspections?id='+id
 return db.rules.some(r=>r.id===id)?'/settings/rules?id='+id:'/appeals'
}
export function alerts(db,role,pid){
 const mine=db.cases.filter(c=>c.pid===pid&&(c.notices.length||c.fine))
 const allowed=c=>role!=='Resident'||mine.includes(c)
 const a=db.events.filter(e=>role==='Administrator'||(role==='Resident'?mine.some(c=>c.id===e.record)&&residentUpdate(e):db.inspections.some(x=>x.id===e.record))).map(e=>({...e,title:e.action}))
 const task=(x,title,key)=>a.unshift({id:x.id+key,record:x.id,title,date:x.date})
 if(role!=='Resident')db.inspections.filter(x=>x.status==='Scheduled').forEach(x=>task(x,'Visit scheduled · '+x.date.slice(0,10),x.date))
 if(role!=='Inspector')for(const c of db.cases.filter(allowed)){
  if(role==='Administrator'&&['Correction Submitted','Pending Review','Under Review'].includes(c.status))task(c,'Review required · '+c.status,c.status)
  if(held(c))task(c,'Appeal on hold',c.appeals.length+'held')
  else if(overdue(c))task(c,'Correction overdue · '+c.due,c.due+'late')
  else if(active(c)&&c.due>=today()&&c.due<=today(3)&&!['Correction Submitted','Under Review'].includes(c.status))task(c,'Correction due soon · '+c.due,c.due+'soon')
 }
 return a.map(e=>({...e,key:role+e.id,url:role==='Resident'?'/resident?id='+e.record:destination(db,e.record)}))
}
