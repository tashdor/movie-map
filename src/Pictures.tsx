import {useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';
import {filmTitle} from './films.mjs';
import {accessibleText} from './spoilers.mjs';
import {RedactedText,RedactedPhoto} from './RedactedText';
import type {Photo,PhotoPair} from './types';

export const photoUrl=(photo:Photo)=>`${import.meta.env.BASE_URL}${photo.src.replace(/^\/?(?:public\/)?/,'')}`;
function Picture({photos,kind,name,onOpen}:{photos:Photo[];kind:'screen'|'place';name:string;onOpen:(photo:Photo)=>void}){
  const [index,setIndex]=useState(0);
  const photo=photos[index]||photos[0];
  if(!photo)return null;
  return <figure>{photo.redacted?<RedactedPhoto/>:<button aria-label={`Enlarge ${kind==='screen'?'screen image':'filming-site photo'} of ${accessibleText(name)}`} onClick={()=>onOpen(photo)}><img className={kind==='screen'?'screen-photo':undefined} src={photoUrl(photo)} alt={accessibleText(photo.alt||(kind==='screen'?`${name} on screen`:`Filming site for ${name}`))} loading="lazy"/></button>}<figcaption><RedactedText text={kind==='screen'?(photo.title?filmTitle(photo.title):'On screen'):(photo.caption||'Filming site')}/>{photo.date&&<span>{photo.date}</span>}{photos.length>1&&<span className="photo-pagination"><button aria-label="Previous movie image" onClick={()=>setIndex((index+photos.length-1)%photos.length)}><ChevronLeft size={12}/></button><span aria-live="polite">{index+1} / {photos.length}</span><button aria-label="Next movie image" onClick={()=>setIndex((index+1)%photos.length)}><ChevronRight size={12}/></button></span>}</figcaption></figure>;
}
export default function Pictures({media,name,onOpen}:{media?:PhotoPair;name:string;onOpen:(photo:Photo)=>void}){
  if(!media)return null;
  return <div className="photo-pair">{(['screen','place'] as const).map(kind=>{const photo=media[kind];if(!photo)return null;const photos=kind==='screen'?[photo,...(media.screenGallery||[])]:[photo];return <Picture key={`${kind}:${photo.title}:${photo.src}`} photos={photos.every(item=>item.redacted)?[photo]:photos} kind={kind} name={name} onOpen={onOpen}/>;})}</div>;
}
