export const chapters = ["One Last Ball", "The Phone", "The Red Ribbon", "His Bad Ankle", "Through the Fence", "Someone on the Bus", "The Girl in Row Three", "One Bad Wheel", "The Whistle", "Home Time"]
export const openingNotes = ["Your best friend is locked in the sports room. The key is across the court.", "Your phone is ringing beside the prefect.", "The gym key is just out of reach.", "Kabir can stand on one foot. The gate is across the yard.", "Dad is outside. Kabir is still on this side of the fence.", "The bus straddles the fence. Its back door is shut.", "The front door sticks. A little girl fits through the window.", "The exit is open. Kabir’s trolley is stuck.", "Three seats stand between the prefect and your friend.", "One last choice gets Kabir home."]
export const outcomes = [["Take the hall", "Cross the court"], ["Grab the phone", "Leave it ringing"], ["Pull the ribbon", "Climb the chair"], ["Carry Kabir", "Take the trolley"], ["Try the gap", "Use the bus"], ["Pull the handle", "Tap the glass"], ["Open front door", "Send her out"], ["Keep the trolley", "Leave the trolley"], ["Blow the whistle", "Hold the door"]]
export function branchName(reel:number,branch:string){
  if(branch==='rewind')return '◀◀  REWIND'
  return reel<2?'':outcomes[reel-2][branch==='alternate'?0:1]
}
export function captionPhrase(line:string,progress:number){
  const tokens=line.trim().split(/\s+/)
  const phrases:string[]=[]
  let current:string[]=[]
  for(const token of tokens){
    current.push(token)
    if(current.length===3||/[.!?,;:”]$/.test(token)){phrases.push(current.join(' '));current=[]}
  }
  if(current.length)phrases.push(current.join(' '))
  const budget=phrases.reduce((n,s)=>n+s.length+2,0)
  let cursor=Math.max(0,progress)*budget
  for(const s of phrases){cursor-=s.length+2;if(cursor<=0)return s}
  return phrases.at(-1)??line
}
