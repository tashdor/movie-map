import {countyContains} from './geo.mjs';

export const ADDRESS_SEARCH_ENDPOINT='https://photon.komoot.io/api/';
export const ADDRESS_SEARCH_BOUNDS=[-118.95,33.70,-117.64,34.83];
const clean=value=>typeof value==='string'?value.trim():'';

export function addressMatches(payload,county){
  if(!Array.isArray(payload?.features))throw Error('Invalid address response');
  const matches=[],seen=new Set();
  for(const feature of payload.features){
    const point=feature?.geometry?.coordinates,p=feature?.properties||{};
    if(feature?.geometry?.type!=='Point'||!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||!countyContains(county,point))continue;
    const street=[clean(p.housenumber),clean(p.street)].filter(Boolean).join(' ');
    const name=clean(p.name),label=street||name;
    if(!label)continue;
    const locality=clean(p.city)||clean(p.district)||clean(p.locality);
    const detail=[name&&name!==label?name:'',locality,clean(p.postcode)].filter(Boolean).join(' · ');
    const key=`${label.toLowerCase()}|${locality.toLowerCase()}|${point.map(n=>n.toFixed(4)).join(',')}`;
    if(seen.has(key))continue;seen.add(key);
    matches.push({id:key,label,detail,coordinates:[...point],zoom:p.type==='house'||p.housenumber?16:p.type==='street'?14:12});
  }
  return matches.slice(0,5);
}

export function createAddressLookup({fetcher=globalThis.fetch,endpoint=ADDRESS_SEARCH_ENDPOINT}={}){
  const cache=new Map();
  return async(query,{county,signal}={})=>{
    const normalized=clean(query).replace(/\s+/g,' ');
    if(normalized.length<3)return [];
    const key=normalized.toLowerCase();
    if(signal?.aborted)throw new DOMException('Search cancelled','AbortError');
    if(cache.has(key))return addressMatches(cache.get(key),county);
    const url=new URL(endpoint);
    for(const [name,value] of Object.entries({q:normalized,bbox:ADDRESS_SEARCH_BOUNDS.join(','),lat:'34.055',lon:'-118.325',limit:'8',lang:'en'}))url.searchParams.set(name,value);
    const response=await fetcher(url.toString(),{signal,credentials:'omit'});
    if(!response.ok)throw Error('Address search unavailable');
    const payload=await response.json(),matches=addressMatches(payload,county);
    if(signal?.aborted)throw new DOMException('Search cancelled','AbortError');
    cache.set(key,payload);if(cache.size>30)cache.delete(cache.keys().next().value);
    return matches;
  };
}
