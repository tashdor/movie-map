import {useEffect,useRef,useState} from 'react';
import {Search,X} from 'lucide-react';
import {createAddressLookup} from './address-search.mjs';

export type AddressMatch={id:string;label:string;detail:string;coordinates:[number,number];zoom:number};
type Props={county:unknown;disabled:boolean;onChoose:(match:AddressMatch)=>void};

export default function AddressSearch({county,disabled,onChoose}:Props){
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[loading,setLoading]=useState(false);
  const [matches,setMatches]=useState<AddressMatch[]|null>(null),[message,setMessage]=useState('');
  const root=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),toggle=useRef<HTMLButtonElement>(null);
  const lookup=useRef(createAddressLookup()),request=useRef<AbortController|null>(null);
  const cancel=()=>{request.current?.abort();request.current=null;setLoading(false);};
  const close=(restoreFocus=false)=>{cancel();setOpen(false);if(restoreFocus)toggle.current?.focus();};
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{
    if(!open)return;
    input.current?.focus();
    const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))close();};
    document.addEventListener('pointerdown',outside);return()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  const search=async()=>{
    cancel();setMatches(null);setMessage('');
    if(query.trim().length<3){setMessage('Enter an address or neighborhood.');return;}
    const controller=new AbortController();request.current=controller;setLoading(true);
    const timeout=window.setTimeout(()=>{
      if(request.current!==controller)return;
      controller.abort();request.current=null;setLoading(false);setMessage('Address search timed out. Try again.');
    },12000);
    try{
      const found=await lookup.current(query,{county,signal:controller.signal}) as AddressMatch[];
      if(request.current===controller){setMatches(found);if(!found.length)setMessage('No matches in L.A. County.');}
    }catch{
      if(request.current===controller&&!controller.signal.aborted)setMessage('Address search unavailable. Try again.');
    }finally{window.clearTimeout(timeout);if(request.current===controller){request.current=null;setLoading(false);}}
  };
  return <div className="address-search" ref={root} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();close(true);}}}>
    <button className="address-search-toggle" ref={toggle} aria-label="Find address" aria-expanded={open} aria-controls="address-search-panel" disabled={disabled} onClick={()=>open?close():setOpen(true)}><Search size={15}/>Address</button>
    {open&&<div id="address-search-panel" className="address-search-panel">
      <form onSubmit={event=>{event.preventDefault();void search();}}>
        <input ref={input} type="search" aria-label="Address or neighborhood" placeholder="Address or neighborhood" autoComplete="off" enterKeyHint="search" value={query} onChange={event=>{cancel();setQuery(event.target.value);setMatches(null);setMessage('');}}/>
        <button type="submit" className="address-search-go" disabled={loading||!query.trim()}>{loading?'…':'Go'}</button>
        <button type="button" className="address-search-close" aria-label="Close address search" onClick={()=>close(true)}><X size={17}/></button>
      </form>
      <div role="status" aria-live="polite" className="address-search-status">{loading?'Searching…':message}</div>
      {!!matches?.length&&<ul aria-label="Address matches">{matches.map(match=><li key={match.id}><button onClick={()=>{onChoose(match);close(true);}}><strong>{match.label}</strong>{match.detail&&<span>{match.detail}</span>}</button></li>)}</ul>}
      <a className="address-search-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    </div>}
  </div>;
}
