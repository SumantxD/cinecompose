// Run against a local CineCompose Vite server. Produces ten narrated 9:16 reels.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {Compiler} from 'inkjs/full'
import {StoryEngine} from '../src/story/StoryEngine.ts'
import {connect} from './browser-audit.mjs'

const url=new URL(process.argv[2]??'http://127.0.0.1:5186/')
const destination=path.resolve(process.argv[3]??'exports/roll-call')
const temp=process.env.ROLL_RENDER_CACHE??fs.mkdtempSync(path.join(os.tmpdir(),'roll-call-render-'))
const fps=24,width=720,height=1280
fs.mkdirSync(destination,{recursive:true});fs.mkdirSync(temp,{recursive:true})
const session='roll-call-export'
execFileSync('agent-browser',['--session',session,'open',new URL('/@vite/client',url).href])
const browser=await connect(session,new URL('/@vite/client',url).href)
const compiled=new Compiler(fs.readFileSync('src/story/roll-call.ink','utf8')).Compile().ToJson()
const ffmpeg=args=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
function list(file,files){fs.writeFileSync(file,files.map(f=>"file '"+path.resolve(f).replaceAll("'","'\\''")+"'").join('\n'))}
try{
  await browser.evaluate(`(async()=>{window.rcTools=await import('/src/roll-call/reel.ts');window.rcCamera=await rcTools.filmCamera(${width},${height});return true})()`)
  for(let i=1;i<=10;i++){
    const n=String(i).padStart(2,'0'),videos=[],waves=[]
    const parts=i===1?['main']:['alternate','rewind','main']
    for(const part of parts){
      const id='rc'+n+'_'+part, scene=JSON.parse(fs.readFileSync('src/scenes/roll-call/'+id+'.json','utf8'))
      const engine=new StoryEngine(compiled);engine.start(id);const beat=engine.next()
      const cut={scene,lines:beat.lines},video=path.join(temp,id+'.h264'),wav=path.join(temp,id+'.wav')
      await browser.evaluate('window.rcCut='+JSON.stringify(cut)+';true')
      if(!fs.existsSync(video)){
        const data=await browser.evaluate(`rcTools.encodeCut(rcCamera,rcCut,${JSON.stringify(beat.choices.map(c=>c.text))},${fps})`)
        fs.writeFileSync(video,Buffer.from(data,'base64'))
      }
      if(!fs.existsSync(wav)){const data=await browser.evaluate('rcTools.mixCut(rcCut)');fs.writeFileSync(wav,Buffer.from(data,'base64'))}
      videos.push(video);waves.push(wav)
      console.log(id,scene.duration+'s')
    }
    const picture=path.join(temp,n+'.h264'),mix=path.join(temp,n+'-audio.txt')
    fs.writeFileSync(picture,Buffer.concat(videos.map(f=>fs.readFileSync(f))));list(mix,waves)
    const out=path.join(destination,'roll-call-'+n+'.mp4')
    ffmpeg(['-r',String(fps),'-f','h264','-i',picture,'-f','concat','-safe','0','-i',mix,'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-14:TP=-1.5:LRA=5','-c:a','aac','-ar','48000','-b:a','144k','-movflags','+faststart',out])
    console.log('Finished',out)
  }
  const movies=path.join(temp,'movies.txt');list(movies,Array.from({length:10},(_,i)=>path.join(destination,'roll-call-'+String(i+1).padStart(2,'0')+'.mp4')))
  ffmpeg(['-f','concat','-safe','0','-i',movies,'-c','copy','-movflags','+faststart',path.join(destination,'roll-call-complete.mp4')])
}finally{
  await browser.evaluate('window.rcCamera?.dispose()').catch(()=>{});browser.close()
  execFileSync('agent-browser',['--session',session,'close'])
}
