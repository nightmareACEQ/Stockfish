import { createRecognizer } from './fenshot/recognize.js';
import { resolveOrientation } from './fenshot/fen.js';
import { placementToFen } from './fenshot/compose.js';
// Fenshot's browser canvas path also runs in this dedicated extension worker.
if (typeof document === 'undefined' && typeof OffscreenCanvas !== 'undefined') globalThis.document = {createElement: name => name === 'canvas' ? new OffscreenCanvas(1, 1) : null};
let recognizer = null;
function getRecognizer(data) {
  if (!recognizer) recognizer = createRecognizer({ modelUrl: data.modelUrl, wasmPaths: { 'ort-wasm-simd.wasm': `${data.wasmPaths}ort-wasm-simd.wasm` } });
  return recognizer;
}
self.onmessage = async ({ data }) => {
  if (data?.type === 'warmup') { getRecognizer(data).warmUp(); self.postMessage({type:'warmup'}); return; }
  if (data?.type !== 'recognize') return;
  try {
    const wasmUrl=data.wasmPaths+'ort-wasm-simd.wasm';const wasmCheck=await fetch(wasmUrl,{cache:'force-cache'});if(!wasmCheck.ok)throw new Error(`ONNX WebAssembly fetch returned HTTP ${wasmCheck.status}: ${wasmUrl}`);await wasmCheck.arrayBuffer();
    const engine=getRecognizer(data);
    const blob=new Blob([data.bytes],{type:data.mime||'image/jpeg'});
    const scan=await engine.recognize(blob);
    if(!scan){self.postMessage({type:'result',id:data.id,ok:false,reason:'No chessboard-like grid found in captured tab.'});return;}
    const oriented=resolveOrientation(scan.placement),placement=oriented.placement||scan.placement;
    const fen=placementToFen(placement,data.turn||'w');
    self.postMessage({type:'result',id:data.id,ok:true,fen,placement,orientation:oriented.orientation||'white',reliable:scan.reliable,meanConfidence:scan.meanConfidence,minConfidence:scan.minConfidence,corners:scan.corners,frame:scan.frame});
  } catch(error) { self.postMessage({type:'result',id:data.id,ok:false,reason:error?.message||String(error)}); }
};
