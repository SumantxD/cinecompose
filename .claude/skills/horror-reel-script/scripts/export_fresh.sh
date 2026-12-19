#!/bin/bash
# usage: export_fresh.sh <scene> <duration>  — a brand-new browser profile per export (no stale audio cache)
S=$1; D=$2; X=exp$RANDOM; STAMP=$(mktemp); touch "$STAMP"
ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)
agent-browser --session $X set viewport 1440 900 >/dev/null 2>&1
agent-browser --session $X open "http://localhost:5186/?studio&episode=extra-period&scene=$S" >/dev/null 2>&1; sleep 14
agent-browser --session $X eval "(async()=>{[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Choreography / Reels').click();await new Promise(r=>setTimeout(r,800));[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Beat plan & MP4').click();await new Promise(r=>setTimeout(r,800));const set=(el,v)=>{const p=Object.getPrototypeOf(el);Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};const size=document.querySelector('[aria-label=\"Reel output size\"]');set(size,[...size.options].find(o=>o.text.includes('1080×1920')).value);set(document.querySelector('[aria-label=\"Reel in point\"]'),'0');set(document.querySelector('[aria-label=\"Reel out point\"]'),'$D');await new Promise(r=>setTimeout(r,400));[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Export stepped MP4').click();await new Promise(r=>setTimeout(r,8000));const s=document.querySelector('.st-export-status');return s?s.textContent:'no status'})()" 2>&1 | tail -1
# wait for the finished status ("N frames at 30 fps"), an error, or ~100 min; any other status (audio prep, encoding) means keep waiting
last=""; same=0
for i in $(seq 1 400); do s=$(agent-browser --session $X eval "(()=>{const s=document.querySelector('.st-export-status');return s?s.textContent:'no status'})()" 2>&1 | tail -1); echo "$s" | grep -qiE "frames at [0-9]+ fps|rror|fail|cancel" && { echo "$s"; break; }
  # a stalled render (lost GPU context, dead page): same status for 4 min -> give up so the chain retries
  if [ "$s" = "$last" ]; then same=$((same+1)); [ $same -ge 16 ] && { echo "STALLED: $s"; break; }; else same=0; last="$s"; fi; sleep 15; done
agent-browser --session $X close >/dev/null 2>&1
# only a file written by this run counts (never hand back an older export)
find "$ROOT/exports" -maxdepth 1 -name 'reel-*.mp4' -newer "$STAMP" | xargs ls -t 2>/dev/null | head -1 | grep . || echo "NO-NEW-EXPORT"
