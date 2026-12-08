import {readOverlays,overlayParam} from './reference-overlays.mjs';
import {selectedTypes,categoryValue} from './location-layers.mjs';

export function timeBounds(appearance) {
  const t = appearance.story_time;
  if (!t || t.year == null) return null;
  return [t.year, t.end_year ?? t.year];
}

export function storySettingLabel(setting,detail=false){
  if(setting?.canonicalLA!==false)return '';
  const label=setting.certainty==='unconfirmed'?'L.A. setting unconfirmed':'Set outside L.A.';
  return detail?`${label} · ${setting.name}`:label;
}

export function journeyKindLabel(journey){
  const kind=journey.kind||({97:'walk',98:'chase',100:'race',226:'chase',300:'chase',340:'chase'})[journey.id];
  return ({chase:'Chase',pursuit:'Chase',walk:'Walk',outing:'Outing',drive:'Drive',itinerary:'Itinerary',race:'Race'})[kind]||'';
}

export function journeyStopGroups(journey){
  const groups=new Map();
  journey.stops.forEach((stop,index)=>{
    const key=stop.coordinates.join(',');
    if(!groups.has(key))groups.set(key,{...stop,numbers:[]});
    groups.get(key).numbers.push(index+1);
  });
  return [...groups.values()];
}

export function matchingAppearances(place, time) {
  if (time.all || time.from <= 1930 && time.to >= 2030) return place.appearances;
  return place.appearances.filter(a => {
    const bounds = timeBounds(a);
    return bounds ? bounds[0] <= time.to && bounds[1] >= time.from : time.undated;
  });
}

function matchingDeaths(place, appearances, time) {
  return (place.deaths || []).filter(death => appearances.some(a => a.title === death.title) &&
    (!death.story_time || matchingAppearances({appearances:[death]}, time).length));
}

export function filterPlaces(places, { query = '', category = 'all', film = '', laOnly = false, time = { all: true } }) {
  const wanted=selectedTypes(category);
  const normalize = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().replace(/[.’'\-]/g,'');
  const tokens = normalize(query.replace(/\b(?:edy|edie)\b/gi,'Eady').replace(/\bmacauley\b/gi,'McCauley')).trim().split(/\s+/).filter(Boolean);
  return places.filter(p => {
    const appearances = matchingAppearances(p, time).filter(a=>(!film||a.title===film)&&(!laOnly||(a.storySetting||p.storySetting)?.canonicalLA!==false));
    if (!appearances.length || !appearances.some(a=>(a.categories||p.categories).some(type=>wanted.includes(type)))) return false;
    if (film && !appearances.some(a => a.title === film)) return false;
    const names = appearances.length === p.appearances.length ? [p.name,p.short] : [];
    const haystack = normalize([...names, p.address, p.area, p.placement?.address||'', p.storySetting?.name||'', ...matchingDeaths(p,appearances,time).flatMap(d=>[d.label||'',...d.people]), ...appearances.flatMap(a => [a.title, a.story_role, a.filming_component, ...(a.characters || []).map(c => c.name)])].join(' '));
    return tokens.every(t => haystack.includes(t));
  });
}

export function timeLabel(a) {
  const t = a.story_time;
  if (!t || t.year == null) return t?.month === 12 && t.day === 24 ? 'Christmas Eve · year unconfirmed' : 'Date unconfirmed';
  if (t.end_year) return t.precision === 'decade' ? `c. ${t.year}s` : `${t.year}–${t.end_year}`;
  const prefix = t.certainty === 'approximate' ? 'c. ' : '';
  return `${prefix}${t.day ? t.day+' ' : ''}${t.month ? new Intl.DateTimeFormat('en', {month:'short', timeZone:'UTC'}).format(new Date(Date.UTC(t.year, t.month - 1, 1))) + ' ' : ''}${t.year}`;
}

export function readState(hash) {
  const q = new URLSearchParams(hash.replace(/^#/, ''));
  const from = Number(q.get('from')), to = Number(q.get('to'));
  const ranged = q.has('from') && q.has('to') && Number.isFinite(from) && Number.isFinite(to);
  let selected = Number(q.get('place')) || null, route = Number(q.get('route')) || null;
  const retiredRoute = {99:202,225:213}[route];
  if(retiredRoute){selected ||= retiredRoute;route=null;}
  if(selected===203)selected=202;
  return { ...readOverlays(q.get('layers')||''), laOnly:q.get('setting')==='la', selected, route, basemap:q.get('view')==='satellite'?'satellite':'map', person:q.get('person')||null, query: q.get('q') || '', category: categoryValue(selectedTypes(q.get('type')||'all')), film: q.get('film') || '', tab: retiredRoute?'places':q.get('tab') === 'people' ? 'people' : q.get('tab') === 'journeys' ? 'journeys' : 'places', time: { all: !ranged || Math.min(from,to)<=1930 && Math.max(from,to)>=2030, from: ranged ? Math.max(1930, Math.min(2030, Math.min(from,to))) : 1930, to: ranged ? Math.max(1930, Math.min(2030, Math.max(from,to))) : 2030, undated: q.get('undated') === '1' } };
}

export function stateHash(state) {
  const q = new URLSearchParams();
  if (state.laOnly) q.set('setting','la');
  if (overlayParam(state)) q.set('layers',overlayParam(state));
  if (state.selected) q.set('place', state.selected);
  if (state.route) q.set('route', state.route);
  if (state.person) q.set('person',state.person);
  if (state.query) q.set('q', state.query);
  if (state.category !== 'all') q.set('type', state.category);
  if (state.film) q.set('film', state.film);
  if (state.tab !== 'places') q.set('tab', state.tab);
  if (state.basemap === 'satellite') q.set('view','satellite');
  if (!state.time.all) { q.set('from', state.time.from); q.set('to', state.time.to); if (state.time.undated) q.set('undated','1'); }
  return q.toString() ? '#' + q : '';
}

export function peopleForEntry(place){
  const names=place.isDeath||place.category==='death'?(place.deaths||[]).flatMap(d=>d.people):place.appearances.flatMap(a=>a.characters?.map(c=>c.name)||place.people);
  return [...new Set(names)];
}

export function associatedPeople(place){
  if(place.baseId&&place.isDeath)return peopleForEntry(place);
  return [...new Set(place.appearances.flatMap(a=>a.characters?.map(c=>c.name)||place.people))];
}

/** @param {{coordinates?: number[], address?: string} | null} [site] */
export function filmingSiteMapsUrl(place,site=null){
  const coordinates=site?site.coordinates:place.productionCoordinates||(place.placement?.kind==='filming-proxy'?place.coordinates:null);
  const verifiedAddress=!site&&place.mapsQuery;
  const query=verifiedAddress||(coordinates?`${coordinates[1]},${coordinates[0]}`:[site?.address||place.address,place.area].filter(Boolean).join(', '));
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function addressReferenceLabel(scope){
  return scope==='story-address'?'Property at story address':'Filming site';
}

export function displayEntries(places,filters={}){
  const {category='all',time={all:true},film='',laOnly=false}=filters;
  const wanted=selectedTypes(category);
  return filterPlaces(places,{...filters,category:'all'}).flatMap(p=>{
    const active=matchingAppearances(p,time).filter(a=>(!film||a.title===film)&&(!laOnly||(a.storySetting||p.storySetting)?.canonicalLA!==false));
    if(!active.length)return [];
    const deaths=matchingDeaths(p,active,time);
    const categories=[...new Set(active.flatMap(a=>a.categories||p.categories))];
    const activeTitles=[...new Set(active.map(a=>a.title))],mediaTitle=film||(activeTitles.length===1?activeTitles[0]:null);
    const media=mediaTitle&&p.mediaByTitle?.[mediaTitle]||p.media;
    const placement=mediaTitle&&p.placementByTitle?.[mediaTitle]||p.placement;
    const settings=active.map(a=>a.storySetting||p.storySetting),storySetting=settings.find(s=>s?.canonicalLA===false)||settings.find(Boolean);
    const base={...p,...(storySetting?{storySetting}:{}),media,placement,appearances:active,deaths,categories,category:active.length!==p.appearances.length?(active[0].categories?.find(c=>c!=='death')||p.category):p.category};
    const entries=[];
    if(p.category==='death'?wanted.includes('death'):categories.some(type=>type!=='death'&&wanted.includes(type)))entries.push({...base,isDeath:p.category==='death'});
    if(deaths.length&&p.category!=='death'&&wanted.includes('death')){
      const people=[...new Set(deaths.flatMap(d=>d.people))];
      const deathTitles=new Set(deaths.map(d=>d.title)),appearances=deaths.flatMap(d=>active.filter(a=>a.title===d.title).map(a=>({...a,
        story_time:d.story_time||a.story_time,story_role:d.story_role||a.story_role,filming_component:d.filming_component||a.filming_component,
        source_ids:[...new Set([...(a.source_ids||[]),...(d.source_ids||[])])],
      })));
      const mediaByTitle=Object.fromEntries(Object.entries(p.mediaByTitle||{}).filter(([title])=>deathTitles.has(title)));
      const media=mediaByTitle[appearances[0].title]||(deathTitles.has(p.media?.screen?.title)?p.media:{place:p.media?.place});
      const settings=appearances.map(a=>a.storySetting||p.storySetting),storySetting=settings.find(s=>s?.canonicalLA===false)||settings.find(Boolean);
      const placementByTitle=Object.fromEntries(Object.entries(p.placementByTitle||{}).filter(([title])=>deathTitles.has(title)));
      const placement=placementByTitle[appearances[0].title]||base.placement;
      const death={...base,id:-p.id,baseId:p.id,isDeath:true,category:'death',categories:['death'],appearances,people,media,mediaByTitle,placement,placementByTitle,storySetting,name:deaths.length===1&&deaths[0].label|| (people.length===1?`${people[0]}’s death`:`Deaths at ${p.name}`)};
      if(!filters.query||filterPlaces([death],{query:filters.query}).length)entries.push(death);
    }
    return entries;
  });
}
export function selectPlace(state,id){return {...state,selected:id,route:state.tab==='journeys'?state.route:null,person:state.tab==='people'?state.person:null};}
export function backState(state){if(state.selected)return {...state,selected:null};if(state.route)return {...state,route:null};if(state.person)return {...state,person:null};return state;}
