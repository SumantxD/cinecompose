import {useEffect,useRef,useState} from 'react'
import {chapters,branchName,captionPhrase,openingNotes} from './chapters'
import {clock} from '../cinematic/clock'
import * as player from '../app/player'
import type {Caption} from '../state/store'
import './player.css'

export function RollCallGate({start,loading,error,play}:{start?:string;loading:boolean;error:boolean;play:(start:string)=>void}){
  const [knot,setKnot]=useState(start??'roll_01')
  return <section className="rc-gate">
    <div className="rc-poster" aria-hidden="true"/>
    <div className="rc-cover">
      <p className="rc-series">CineCompose <span>/</span> Interactive cinema</p>
      <div className="rc-heading"><span>After the Last Bell</span><h1>Roll Call</h1></div>
      <p className="rc-logline">{knot==='roll_01'?'Your ball rolls under the sports room door. Somebody rolls it back.':openingNotes[Number(knot.slice(-2))-1]}</p>
      <div className="rc-play">
        <label>Start at<select value={knot} onChange={e=>setKnot(e.target.value)}>
          {chapters.map((title,i)=><option key={title} value={'roll_'+String(i+1).padStart(2,'0')}>{String(i+1).padStart(2,'0')} · {title}</option>)}
        </select></label>
        <button disabled={loading} onClick={()=>play(knot)} aria-label="Play Roll Call with sound"><span aria-hidden="true">▶</span> {loading?'Opening…':'Play with sound'}</button>
      </div>
      <small>{error?'Could not open this part. Try again.':'10 parts   ·   19 min   ·   Two endings'}</small>
    </div>
  </section>
}

export function RollCallCaption({caption}:{caption:Caption}){
  const ref=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    let raf=0
    const update=()=>{const phrase=captionPhrase(caption.text,(clock.t-(caption.start??0))/(caption.duration??1))
      if(ref.current&&ref.current.textContent!==phrase)ref.current.textContent=phrase
      raf=requestAnimationFrame(update)}
    update();return()=>cancelAnimationFrame(raf)
  },[caption])
  return <div className="rc-words" aria-label={caption.text}><span ref={ref} aria-hidden="true"/></div>
}

export function RollCallStrip({playing}:{playing:boolean}){
  const [paused,setPause]=useState(player.paused)
  const track=player.scene.props?.rollCall
  useEffect(()=>()=>{if(player.paused)player.setPaused(false)},[])
  if(!track)return null
  return <>
    {track.reel>1&&<div className="rc-strip">Part {String(track.reel).padStart(2,'0')} <i>/</i> {chapters[track.reel-1]}
    </div>}
    {playing&&<button className="rc-pause" aria-label={paused?'Resume film':'Pause film'} onClick={()=>{player.setPaused(!paused);setPause(!paused)}}>{paused?'▶':'Ⅱ'}</button>}
    {track.reel>1&&<span className="rc-path">{branchName(track.reel,track.branch)}</span>}
    {track.branch==='rewind'&&<div className="rc-tracking" aria-hidden="true"/>}
  </>
}
