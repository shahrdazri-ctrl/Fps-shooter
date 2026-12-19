import type {State,Event} from '../sim/match.ts'

// The frame body is shared across seats. Keep full precision for replay
// of timers, stair supports and shot cadence on the owner's client.
export function broadcast(state:State,events:Event[]){
 const body=JSON.stringify(state),current=JSON.stringify(events)
 return (id:number,ack:number,older?:Event[],frame=0)=>{
  const cues=older?.length?JSON.stringify(older.concat(events)):current
  return '{"frame":'+frame+',"id":'+id+',"ack":'+ack+',"s":'+body+',"events":'+cues+'}'
 }
}
