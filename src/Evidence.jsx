import React, { useRef, useState } from 'react'
import { Camera, Expand, ImagePlus, Trash2, X, UploadCloud, Replace } from 'lucide-react'
import './evidence.css'

const allowed = 'image/jpeg,image/png,image/webp'
const limit = 6
const examples = [['/before.webp', 'Blocked access'], ['/after.webp', 'Cleared area']]

async function compress(file) {
  if (!allowed.split(',').includes(file.type)) throw Error('Choose a JPEG, PNG or WebP image.')
  if (!file.size || file.size > 10 * 1024 ** 2) throw Error('Each photo must be non-empty and under 10 MB.')
  const head = new Uint8Array(await file.slice(0,12).arrayBuffer())
  const magic = String.fromCharCode(...head)
  const ok = {
    'image/jpeg':head[0]===255 && head[1]===216 && head[2]===255,
    'image/png':head[0]===137 && magic.slice(1,4)==='PNG',
    'image/webp':magic.startsWith('RIFF') && magic.endsWith('WEBP')
  }
  if (!ok[file.type]) throw Error('This file does not match its image format.')
  const bitmap = await createImageBitmap(file).catch(()=>null)
  if (!bitmap) throw Error('This photo could not be decoded. Try a different photo.')
  try {
    if (bitmap.width * bitmap.height > 48e6) throw Error('Use a photo of 48 megapixels or smaller.')
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/jpeg', .86)
  } finally { bitmap.close() }
}

export function Zoom({src, caption='Evidence', children}) {
  const dialog = useRef()
  return <>
    <button type="button" className="cg-enlarge" aria-label={'Enlarge '+caption} onClick={()=>dialog.current.showModal()}>
      {children || <img src={src} alt={caption}/>}<Expand size={16}/>
    </button>
    <dialog className="cg-zoom" ref={dialog} aria-label={caption} onClick={e=>e.target===dialog.current && dialog.current.close()}>
      <div className="spread"><b>{caption}</b><button type="button" className="secondary" aria-label="Close preview" onClick={()=>dialog.current.close()}><X size={17}/></button></div>
      <img src={src} alt={caption}/>
    </dialog>
  </>
}

export default function Evidence({ photos=[], onChange, defaultLabel='Before', labels, onLabels, selected, onSelect }) {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [drag,setDrag] = useState(false)
  const files=useRef(), camera=useRef(), replace=useRef(), at=useRef(-1)
  const add = async (images,index=-1) => {
    if (busy || !images.length) return
    setBusy(true)
    setError('')
    try {
      if (index<0 && photos.length + images.length > limit) throw Error('Up to six photos per submission. Remove one to continue.')
      const next=[...photos]
      for (const image of images) {
        const src = typeof image==='string' ? image : await compress(image)
        if (next.includes(src)) throw Error('That photo is already attached.')
        if (index<0) next.push(src)
        else next[index]=src
      }
      onChange(next)
      onSelect?.(index<0?next.length-1:index)
    } catch (e) { setError(e.message || 'Unable to load this image.') }
    finally { setBusy(false) }
  }
  const choose = (e,i) => {add(Array.from(e.target.files),i);e.target.value=''}
  const meta = (src,i) => labels?.[i] || {label:src==='/after.webp'?'After':defaultLabel, caption:'', date:new Date().toISOString()}
  const update = (i,changes) => onLabels(photos.map((src,j)=>({...meta(src,j),...i===j?changes:{}})))
  return <section className="cg-evidence">
    <div className={'ev-drop'+(drag?' dragging':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);add([...e.dataTransfer.files])}}>
      <UploadCloud size={24} color="#047857"/>
      <strong>{busy?'Preparing photos…':'Drop photos here or choose a source'}</strong>
      <small>JPEG, PNG or WebP · 10 MB each · {photos.length}/{limit} attached</small>
      <div className="row">
        <button type="button" disabled={busy} onClick={()=>camera.current.click()}><Camera size={17}/>Take photo</button>
        <button type="button" disabled={busy} className="secondary" onClick={()=>files.current.click()}><ImagePlus size={17}/>Choose files</button>
      </div>
      <input type="file" style={{display:'none'}} multiple accept={allowed} aria-label="Choose files" ref={files} onChange={e=>choose(e)}/>
      <input type="file" style={{display:'none'}} accept={allowed} capture="environment" aria-label="Take photo" ref={camera} onChange={e=>choose(e)}/>
      <input type="file" style={{display:'none'}} accept={allowed} aria-label="Replace photo" ref={replace} onChange={e=>choose(e,at.current)}/>
    </div>
    <p className="ev-hint">Stored in this browser. Use fictional property photos only.</p>
    <div className="ev-examples">
      {examples.map(([src,text])=><button key={src} type="button" disabled={busy || photos.includes(src)} className="secondary" onClick={()=>add([src])}><img src={src} alt=""/><span><small>Example</small>{text}</span></button>)}
    </div>
    {error && <p role="alert" className="ev-error">{error}</p>}
    {photos.map((src,i)=><div className="ev-photo" key={i}>
      <Zoom src={src} caption={meta(src,i).caption||meta(src,i).label+' photo '+(i+1)}/>
      <div>
        {onLabels && <div className="ev-fields"><label>Label<select value={meta(src,i).label} onChange={e=>update(i,{label:e.target.value})}><option>Before</option><option>After</option><option>Detail</option></select></label>
          <label>Caption<input maxLength={200} value={meta(src,i).caption} placeholder="What is visible?" onChange={e=>update(i,{caption:e.target.value})}/></label></div>}
        <div className="row">
          {onSelect && photos.length>1 && <button className={selected===i?'':'secondary'} type="button" aria-pressed={selected===i} onClick={()=>onSelect(i)}>{selected===i?'Selected':'Select'}</button>}
          <button disabled={busy} type="button" className="secondary" onClick={()=>{at.current=i;replace.current.click()}}><Replace size={15}/>Replace</button>
          <button disabled={busy} type="button" className="secondary" onClick={()=>{onChange(photos.filter((_,j)=>i!==j));onSelect?.(0);setError('')}}><Trash2 size={15}/>Remove</button>
        </div>
      </div>
    </div>)}
  </section>
}
