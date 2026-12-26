function loadImage(src) {
  const image = new Image()
  image.src=src
  return image.decode().then(()=>image)
}
function pixels(image, x=0, y=0, width=1, height=1) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 224
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,x*image.width,y*image.height,width*image.width,height*image.height,0,0,224,224)
  return ctx.getImageData(0,0,224,224).data
}
export async function detect(src, status, signal){
  status('Preparing evidence…')
  const [photo,before,after]=await Promise.all([src,'/before.webp','/after.webp'].map(loadImage))
  if(signal.aborted) throw Error('Cancelled')
  const worker=new Worker(new URL('./vision.worker.js',import.meta.url),{type:'module'})
  const crops=[pixels(photo), pixels(photo,.18,.18,.64,.64),pixels(photo,.15,.53,.7,.45)]
  const references=[pixels(before),pixels(after)]
  return new Promise((resolve,reject)=>{
    const finish=(ok,value)=>{clearTimeout(timer);worker.terminate();ok?resolve(value):reject(value)}
    const timer = setTimeout(()=>finish(false,'Analysis timeout'),30000)
    signal.addEventListener('abort',()=>finish(false,'Cancelled'),{once:true})
    worker.onerror=e=>finish(false,e.message)
    worker.onmessage=({data})=>{
      if(data.status) status(data.status)
      else if (data.result && typeof data.result.observation==='string' && (data.result.number===null || [101,102,103,104,105,106].includes(data.result.number))) finish(true,data.result)
      else finish(false,data.error||'Invalid model output')
    }
    worker.postMessage({crops,references,tiny:Math.min(photo.width,photo.height)<80})
  })
}
