// Batch-only caller policy. This is not a game runtime feature.
import {resolveAnimationFrame} from '../../../../src/tileset-animation.mjs';
export function sampleEffect(animation,elapsedMs,mode='once',gapMs=200){
 if(!['once','repeat'].includes(mode))throw new TypeError('mode must be once or repeat');
 if(!Number.isFinite(elapsedMs)||elapsedMs<0)throw new TypeError('elapsedMs must be non-negative');
 if(!Number.isInteger(gapMs)||gapMs<0)throw new TypeError('gapMs must be a non-negative integer');
 const native=resolveAnimationFrame(animation,elapsedMs),total=animation.durations_ms.reduce((a,b)=>a+b,0);
 if(animation.loop)return {tileId:native,frame:animation.frames.indexOf(native),visible:true,ended:false,phaseMs:elapsedMs%total};
 const phase=mode==='repeat'?elapsedMs%(total+gapMs):elapsedMs,visible=phase<total;
 return {tileId:visible?resolveAnimationFrame(animation,phase):null,frame:visible?animation.frames.indexOf(resolveAnimationFrame(animation,phase)):null,visible,ended:mode==='once'&&elapsedMs>=total,phaseMs:phase};
}
