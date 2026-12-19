// Portrait master: same set, rig, authored camera curves and audio timeline as the episode.
import * as T from 'three'
import {sampleShot} from '../cinematic/curve'
import {renderSceneAudio} from '../audio/sceneMix'
import {furniture} from './sets'
import {makeStage} from './stage'
import {branchName,captionPhrase} from './chapters'
import {VOICES} from '../audio/voices'
import type {SceneConfig} from '../cinematic/types'
import type {Line} from '../story/StoryEngine'

export interface Cut {scene:SceneConfig;lines:Line[]}

function asBase64(blob:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)})
}
export async function mixCut(cut:Cut){
  const audio=await renderSceneAudio(cut.scene,cut.lines,{start:0,end:cut.scene.duration})
  if(!audio)throw Error('Empty soundtrack')
  return asBase64(audio.blob)
}
export async function filmCamera(width:number,height:number){
  const gl=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
  gl.setSize(width,height,false)
  const world=new T.Scene(),stage=makeStage(await furniture())
  world.add(stage.root);world.background=new T.Color('#a99c83')
  const cam=new T.PerspectiveCamera(44,width/height,.05,100)
  const film=document.createElement('canvas');film.width=width;film.height=height
  const ctx=film.getContext('2d',{alpha:false})!
  const shade=ctx.createRadialGradient(width*.5,height*.43,width*.27,width*.5,height*.47,height*.65)
  shade.addColorStop(0,'rgba(14,21,26,0)');shade.addColorStop(1,'rgba(12,18,23,.48)')
  function text(s:string,x:number,y:number,size:number,color='#fff8e8'){
    ctx.font=`800 ${size}px Arial,sans-serif`;ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.shadowColor='#10171b';ctx.shadowBlur=width*.009;ctx.fillText(s,x,y,width*.89);ctx.shadowBlur=0
  }
  function draw(cut:Cut,t:number,options:string[]){
    const cfg=cut.scene,track=cfg.props!.rollCall!
    let idx=0,local=Math.min(t,cfg.duration-.00001)
    while(idx<cfg.shots.length-1&&local>=cfg.shots[idx].duration){local-=cfg.shots[idx].duration;idx++}
    const shot=cfg.shots[idx],sample=sampleShot(shot,local)
    stage.update(track,idx,t,local/shot.duration)
    cam.fov=shot.fovPortrait??shot.fov;cam.updateProjectionMatrix();cam.position.set(...sample.position);cam.lookAt(...sample.aim)
    gl.render(world,cam);ctx.drawImage(gl.domElement,0,0);ctx.fillStyle=shade;ctx.fillRect(0,0,width,height)
    const current=cut.lines.find(l=>t>=(l.at??0)&&t<(l.at??0)+(l.hold??0))
    if(current){const d=VOICES[current.vo??'']?.duration??current.hold??1
      text(captionPhrase(current.text,(t-(current.at??0))/d).toUpperCase(),width*.5,height*(track.cuts[idx].lens==='insert'?.75:.65),width*.067)
    }
    const badge=branchName(track.reel,track.branch)
    if(track.reel>1&&track.branch!=='rewind'&&t<4)text('ROLL CALL   /   PART '+String(track.reel).padStart(2,'0'),width*.5,height*.062,width*.027,'#f2d7a4')
    if(badge&&(track.branch!=='main'||t<5)){
      ctx.font=`bold ${width*.03}px Arial`;const w=ctx.measureText(badge.toUpperCase()).width+width*.075
      ctx.fillStyle='#f3ebd8';ctx.beginPath();ctx.roundRect((width-w)/2,height*.105,w,height*.039,16);ctx.fill()
      text(badge.toUpperCase(),width/2,height*.124,width*.03,'#263935')
    }
    if(track.branch==='rewind'){
      ctx.fillStyle='rgba(191,218,218,.24)'
      for(let j=0;j<7;j++){const y=((j*.184+t*(j%2?1.36:1.13))%1)*height;ctx.fillRect(0,y,width,height*(j%3===0?.021:.004))}
    }
    if(options.length&&t>cfg.duration-3.8){
      options.forEach((label,i)=>{const x=width*.5,y=height*(.795+i*.065)
        ctx.fillStyle='rgba(22,31,34,.9)';ctx.beginPath();ctx.roundRect(width*.14,y,width*.72,height*.045,14);ctx.fill()
        ctx.strokeStyle=i?'#d1a260':'#9cc4ba';ctx.lineWidth=2;ctx.stroke()
        text((i?'B   ':'A   ')+label.toUpperCase(),x,y+height*.023,width*.032)
      })
    }
    return film
  }
  return {draw,dispose(){stage.dispose();gl.dispose();gl.forceContextLoss()}}
}
export async function encodeCut(camera:Awaited<ReturnType<typeof filmCamera>>,cut:Cut,choices:string[],fps:number){
  const film=camera.draw(cut,0,choices)
  const config:VideoEncoderConfig={codec:'avc1.42002a',width:film.width,height:film.height,framerate:fps,bitrate:2400000,latencyMode:'realtime',avc:{format:'annexb'}}
  const support=await VideoEncoder.isConfigSupported(config)
  if(!support.supported)throw Error('H.264 WebCodecs unavailable')
  const chunks:ArrayBuffer[]=[];let failure:Error|undefined
  const enc=new VideoEncoder({output(chunk){const data=new ArrayBuffer(chunk.byteLength);chunk.copyTo(data);chunks.push(data)},error(e){failure=e}})
  enc.configure(config)
  const frames=Math.round(cut.scene.duration*fps)
  try {
    for(let f=0;f<frames;f++){
      const image=camera.draw(cut,f/fps,choices)
      const frame=new VideoFrame(image,{timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)})
      enc.encode(frame,{keyFrame:f%(fps*2)===0});frame.close()
      if(enc.encodeQueueSize>8)await enc.flush()
      if(failure)throw failure
    }
    await enc.flush()
    if(failure)throw failure
    return asBase64(new Blob(chunks,{type:'video/h264'}))
  }finally{if(enc.state!=='closed')enc.close()}
}
