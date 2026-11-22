import {useEffect,useRef,useState} from 'react';
import {Pause,Play} from 'lucide-react';
import {eras} from './location-layers.mjs';
import {dragTimeRange,shiftTimeRange,FIRST_YEAR,LAST_YEAR} from './time-range.mjs';
import type {TimeFilter} from './types';

type Drag={pointerId:number;startX:number;width:number;time:TimeFilter;lastFrom:number;lastTo:number};
export default function Timeline({time,onChange,collapsed}:{time:TimeFilter;onChange:(value:TimeFilter)=>void;collapsed:boolean}){
  const [playing,setPlaying]=useState(false),[dragging,setDragging]=useState(false);
  const track=useRef<HTMLDivElement>(null),drag=useRef<Drag|null>(null);
  const from=time.all?FIRST_YEAR:time.from,to=time.all?LAST_YEAR:time.to,span=to-from;
  useEffect(()=>{if(collapsed){setPlaying(false);drag.current=null;setDragging(false);}},[collapsed]);
  useEffect(()=>{if(time.all)setPlaying(false);},[time.all]);
  useEffect(()=>{if(!playing)return;const timer=window.setInterval(()=>onChange({...time,all:false,from:time.from>=2020?1930:time.from+1,to:time.from>=2020?1939:Math.min(2030,time.to+1)}),1100);return()=>clearInterval(timer);},[playing,time,onChange]);
  const range=(start:number,end:number)=>{setPlaying(false);onChange({...time,from:start,to:end,all:start===FIRST_YEAR&&end===LAST_YEAR});};
  const move=(event:React.PointerEvent<HTMLButtonElement>)=>{
    const current=drag.current;if(!current||current.pointerId!==event.pointerId)return;
    const next=dragTimeRange(current.time,current.startX,event.clientX,current.width);
    if(next.from===current.lastFrom&&next.to===current.lastTo)return;
    current.lastFrom=next.from;current.lastTo=next.to;onChange(next);
  };
  const finish=(event:React.PointerEvent<HTMLButtonElement>,commit=false)=>{
    if(drag.current?.pointerId!==event.pointerId)return;
    if(commit)move(event);
    drag.current=null;setDragging(false);
    if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <section id="story-timeline" className="timeline" aria-label="Story date range">
    <div className="time-heading"><strong>{time.all?'All time':from===to?from:<>{from}<span>—</span>{to}</>}</strong><button aria-label={playing?'Pause timeline':'Play timeline'} onClick={()=>{if(time.all)onChange({...time,all:false,from:1930,to:1939});setPlaying(!playing);}}>{playing?<Pause size={16}/>:<Play size={16}/>}</button></div>
    <div className="time-ruler"><div className="range-track" ref={track}>
      <input aria-label="Start year" type="range" min={FIRST_YEAR} max={LAST_YEAR} value={from} onChange={event=>range(Math.min(+event.target.value,to),to)}/>
      <input aria-label="End year" type="range" min={FIRST_YEAR} max={LAST_YEAR} value={to} onChange={event=>range(from,Math.max(from,+event.target.value))}/>
      <button type="button" role="slider" aria-label="Move year range" aria-orientation="horizontal" aria-valuemin={FIRST_YEAR} aria-valuemax={LAST_YEAR-span} aria-valuenow={from} aria-valuetext={`${from} to ${to}`} aria-description="Drag or use arrow keys to move both years." disabled={span===LAST_YEAR-FIRST_YEAR} className={`range-selection${dragging?' dragging':''}`} style={{left:`${(from+to)/2-FIRST_YEAR}%`,width:`max(28px, ${span}%)`}}
        onPointerDown={event=>{
          if(event.button!==0||event.isPrimary===false||!track.current)return;
          event.preventDefault();event.stopPropagation();setPlaying(false);event.currentTarget.focus({preventScroll:true});
          drag.current={pointerId:event.pointerId,startX:event.clientX,width:track.current.getBoundingClientRect().width,time:{...time},lastFrom:from,lastTo:to};
          event.currentTarget.setPointerCapture(event.pointerId);setDragging(true);
        }}
        onPointerMove={move} onPointerUp={event=>finish(event,true)} onPointerCancel={event=>finish(event)} onLostPointerCapture={event=>{if(drag.current?.pointerId===event.pointerId){drag.current=null;setDragging(false);}}}
        onKeyDown={event=>{
          const step=event.shiftKey?10:1;
          const delta=({ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,PageDown:-10,PageUp:10,Home:FIRST_YEAR-from,End:LAST_YEAR-to} as Record<string,number>)[event.key];
          if(delta===undefined)return;event.preventDefault();setPlaying(false);onChange(shiftTimeRange(time,delta));
        }}/>
    </div><div className="ruler-ticks">{[1930,1940,1950,1960,1970,1980,1990,2000,2010,2020,2030].map(year=><span key={year}>{year%20===10?year:''}</span>)}</div></div>
    <div className="time-presets"><button className={time.all?'chosen':''} aria-pressed={time.all} onClick={()=>{setPlaying(false);onChange({...time,all:true,from:FIRST_YEAR,to:LAST_YEAR});}}>All time</button>{eras.map(({label,from,to})=><button key={from} className={!time.all&&time.from===from&&time.to===to?'chosen':''} aria-pressed={!time.all&&time.from===from&&time.to===to} onClick={()=>range(from,to)}>{label}</button>)}</div>
  </section>;
}
