// Inference only. No OCR, user prompts, generative calls or outgoing image requests.
import * as tf from '@tensorflow/tfjs'
import {setWasmPaths} from '@tensorflow/tfjs-backend-wasm'
import {labels} from './labels'

const progress = status => self.postMessage({status})
const match = [
  [/^(ashcan|plastic bag|carton|garbage truck|crate|shopping basket)$/, 102, 'Possible waste or bulky items', 'Verify the contents and whether the path is obstructed.'],
  [/^(chainlink fence|picket fence|worm fence)$/,105,'Fence visible • condition unknown','Check for damage on site.'],
  [/^(minivan|pickup|sports car|cab|moving van|convertible|motor scooter|recreational vehicle|tow truck|limousine|jeep|car wheel|beach wagon|streetcar|passenger car|racer|mountain bike|minibus|school bus)$/,103,'Possible parked vehicle','Check access and posted parking rules on site.'],
  [/^(barrow|shopping cart|barricade|traffic light|wheelbarrow)$/,106,'Possible obstruction','Verify that access is affected.'],
  [/^(flowerpot|pot|rapeseed|cardoon|daisy|lawn mower|mushroom)$/,101,'Possible vegetation or garden items','Check for overgrowth in person.'],
  [/^(tile roof|thatched roof|sliding door|window shade|window screen|shoji|patio|porch|balcony|barn|greenhouse)$/,104,'Exterior visible • condition unknown','Check the exterior for damage.']
]

function classify(model, rgba) {
  return tf.tidy(()=>{
    const input = tf.tensor3d(new Uint8Array(rgba.buffer),[224,224,4],'int32').slice([0,0,0],[-1,-1,3]).toFloat().div(127.5).sub(1)
    const [scores, embedding] = model.predict(input.expandDims(0))
    const {indices,values} = tf.topk(scores.squeeze(),5)
    const features = embedding.div(embedding.norm().add(1e-6))
    return { vector: features.dataSync(), classes:Array.from(indices.dataSync(), (k,i)=>[labels[k].split(',')[0],values.dataSync()[i]]), contrast:tf.moments(input.mean(-1)).variance.dataSync()[0] }
  })
}
function similarity(a,b){ return a.reduce((sum,x,i)=>sum+x*b[i],0) }
function analyze(predictions, references, tiny) {
  const first=predictions[0]
  const [blocked,clear]=references.map(r=>similarity(r.vector,first.vector))
  const raw = predictions.map(p=>p.classes[0][0]).filter(x=>!['groom','scuba diver','ballplayer'].includes(x))
  const findings = {source:'MobileNet v1 • on device', priority:'Normal', number:null, missing:'On-site context and a second angle.', labels:[...new Set(raw)]}
  if(tiny || first.contrast<0.003) return {...findings,observation:'Insufficient evidence',detail:'The photo is too small or lacks visual contrast.',missing:'A sharper, evenly lit image.'}
  if(blocked>.94 && blocked>clear+.015) return {...findings,priority:'High',number:102,observation:'Possible waste blocking pedestrian access',detail:'Visual features closely match the reference with bags and boxes across the sidewalk.',missing:'Verify the obstruction and collection schedule on site.'}
  if(clear>.94 && clear>blocked+.015) return {...findings,observation:'No apparent issue',detail:'Visual features closely match the reference with a clear sidewalk.',missing:'Confirm the rest of the path in person.'}
  const candidates=[]
  predictions.forEach((p,i)=>p.classes.forEach(([name,score])=>{
    const m=match.find(([pattern])=>pattern.test(name))
    if(m && score>=.12) candidates.push({m,name,score,i})
  }))
  const best = candidates.sort((a,b)=>b.score-a.score)[0]
  if (!best) return {...findings,observation:'Unknown • no reliable policy match',detail:'No supported object class was prominent enough to suggest a rule.'}
  const {m:[,number,observation,missing], name,i} = best
  return {...findings,number,observation,missing,detail:'The '+['full image','center crop','lower crop'][i]+' resembles the “'+name+'” class. Object recognition alone cannot determine a violation.'}
}

self.onmessage=async ({data})=>{
  try{
    progress('Loading local MobileNet weights…')
    setWasmPaths('/vision/')
    const loaded=await tf.setBackend('wasm').catch(()=>false)
    if(!loaded) await tf.setBackend('cpu')
    const network=await tf.loadLayersModel(self.location.origin+'/vision/model.json')
    const model=tf.model({inputs:network.inputs,outputs:[network.outputs[0],network.getLayer('global_average_pooling2d_1').output]})
    progress('Checking full image and two crops…')
    const predictions = data.crops.map(p=>classify(model,p))
    progress('Comparing scene embeddings…')
    const refs=data.references.map(p=>classify(model,p))
    self.postMessage({result:analyze(predictions,refs,data.tiny)})
  }catch(e){self.postMessage({error:String(e)})}
}
