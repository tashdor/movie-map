import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {Map as AtlasMap} from 'maplibre-gl';
import {ExternalLink,X} from 'lucide-react';
import Pictures from './Pictures';
import {RedactedText} from './RedactedText';
import {filmColor} from './colors';
import {filmTitle,imdbUrl} from './films.mjs';
import {filmingSiteMapsUrl,addressReferenceLabel,peopleForEntry,storySettingLabel,timeLabel} from './logic.mjs';
import {accessibleText,isRedacted} from './spoilers.mjs';
import {mapCardPosition} from './map-card-position.mjs';
import type {Photo,Place} from './types';

type Props={map:AtlasMap|null;place:Place;onClose:()=>void;onFilm:(title:string)=>void;onPerson:(name:string)=>void;onPhoto:(photo:Photo)=>void};
export default function MapPlacePopup({map,place,onClose,onFilm,onPerson,onPhoto}:Props){
  const [host,setHost]=useState<HTMLDivElement|null>(null),[desktop,setDesktop]=useState(()=>window.matchMedia('(min-width:761px)').matches);
  const close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    const query=window.matchMedia('(min-width:761px)'),change=()=>setDesktop(query.matches);
    query.addEventListener('change',change);return()=>query.removeEventListener('change',change);
  },[]);
  useEffect(()=>{
    if(!map||!desktop||!place.coordinates)return;
    const element=document.createElement('div');element.className='place-map-popup';map.getContainer().parentElement!.append(element);
    let focused=false;
    const position=()=>{
      const viewport=map.getContainer(),width=Math.min(380,viewport.clientWidth-32);
      element.style.setProperty('--map-card-height',`${Math.max(100,viewport.clientHeight-34)}px`);
      element.style.setProperty('--map-card-width',`${width}px`);
      const point=map.project(place.coordinates!),layout=mapCardPosition(point,{width:viewport.clientWidth,height:viewport.clientHeight},{width,height:element.offsetHeight});
      Object.assign(element.style,{left:`${layout.left}px`,top:`${layout.top}px`,visibility:layout.visible?'visible':'hidden'});
      const card=element.querySelector<HTMLElement>('section');
      if(layout.visible&&card&&!focused){focused=true;card.focus({preventScroll:true});}
    };
    const dismiss=()=>close.current();
    const observer=new ResizeObserver(position);observer.observe(element);map.on('move',position);map.on('resize',position);map.on('click',dismiss);position();setHost(element);
    return()=>{observer.disconnect();map.off('move',position);map.off('resize',position);map.off('click',dismiss);element.remove();setHost(null);};
  },[map,place.id,desktop]);
  if(!host||!desktop)return null;
  const titles=[...new Set(place.appearances.map(a=>a.title))],people=peopleForEntry(place).filter((name:string)=>!isRedacted(name));
  return createPortal(<section tabIndex={-1} className="map-place-card" aria-label="Location on map" style={{'--film-color':filmColor(titles[0])} as React.CSSProperties} onPointerDown={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()} onDoubleClick={event=>event.stopPropagation()} onWheel={event=>event.stopPropagation()} onKeyDown={event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();onClose();map?.getContainer().querySelector<HTMLButtonElement>('.atlas-marker.selected .marker-icon')?.focus({preventScroll:true});}}}>
    <div className="map-place-films">{titles.map(title=><div key={title}><button style={{'--film-color':filmColor(title)} as React.CSSProperties} onClick={()=>onFilm(title)} aria-label={`Show ${title} locations`}>{filmTitle(title)}</button>{imdbUrl(title)&&<a href={imdbUrl(title)} target="_blank" rel="noreferrer" aria-label={`IMDb: ${filmTitle(title)}`}>IMDb<ExternalLink size={10}/></a>}</div>)}</div>
    <header><h2><RedactedText text={place.name}/></h2><button className="map-place-close" onClick={onClose} aria-label="Close map location card"><X size={18}/></button></header>
    {place.storySetting?.canonicalLA===false&&<div className="story-setting">{storySettingLabel(place.storySetting,true)}</div>}
    <div className="map-place-address"><RedactedText text={place.placement?.address||place.area}/></div>
    <Pictures media={place.media} addressScope={place.addressScope} name={place.name} onOpen={onPhoto}/>
    <div className="map-place-appearances">{place.appearances.map((appearance,index)=><div key={index}><small><RedactedText text={timeLabel(appearance)}/>{titles.length>1&&<> · {filmTitle(appearance.title)}</>}</small><RedactedText text={appearance.story_role}/></div>)}</div>
    {!!people.length&&<div className="map-place-people">{people.map((name:string)=><button key={name} onClick={()=>onPerson(name)}>{name}</button>)}</div>}
    <div className="map-place-links">{(place.productionSites?.length?place.productionSites:[null]).map((site,index)=><div key={index}>{(site||place.address!==place.placement?.address)&&<><small>{site?.label||addressReferenceLabel(place.addressScope)}</small><span><RedactedText text={site?.address||place.address}/></span></>}<a href={filmingSiteMapsUrl(place,site)} target="_blank" rel="noreferrer" aria-label={site?.component?`Google Maps: ${accessibleText(site.component)}`:'Google Maps'}>Google Maps<ExternalLink size={11}/></a></div>)}</div>
  </section>,host);
}
