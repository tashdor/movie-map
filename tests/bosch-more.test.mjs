import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {displayEntries,filmingSiteMapsUrl,readState as numericState} from '../src/logic.mjs';
import {createAtlasLinks} from '../src/links.mjs';
import {countyContains} from '../src/geo.mjs';
import {presentPlace,REDACTED} from '../src/spoilers.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const data=read('../src/data/atlas.json'),research=read('../research/bosch-more-locations.json'),county=read('../public/la-county.geojson'),spoilers=read('../research/spoiler-audit.json');
const filter={film:'Bosch',laOnly:true},time=year=>({all:false,from:year,to:year,undated:false});
const ids=research.places.map(p=>p.mergeInto||p.id),entries=displayEntries(data.places,filter),get=id=>entries.find(p=>p.id===id);

test('Bosch gains 25 evidenced locations with real address points, episode contexts and credited site images',()=>{
  assert.equal(ids.length,25);assert.equal(new Set(ids).size,25);
  assert.equal(entries.filter(p=>!p.isDeath).length,36);
  const sourceIds=new Set(data.sources.map(s=>s.id));
  for(const id of ids){
    const place=get(id);assert.ok(place,`Missing Bosch place ${id}`);assert.ok(countyContains(county,place.coordinates),place.name);
    assert.ok(place.address&&place.placement.sourceIds.length);
    for(const a of place.appearances){
      assert.equal(a.title,'Bosch');assert.ok(a.episodes.length);assert.ok(a.story_time.year>=2014&&a.story_time.year<=2020);
      for(const source of [...a.source_ids,...a.story_time.source_ids,...place.placement.sourceIds])assert.ok(sourceIds.has(source),source);
    }
    assert.ok(place.media.place.sourceUrl&&place.media.place.credit);
    for(const photo of [place.media.place,place.media.screen].filter(Boolean))assert.ok(fs.statSync(new URL('../public/'+photo.src,import.meta.url)).size>1000,photo.src);
    if(place.media.screen)assert.equal(place.media.screen.title,'Bosch');
    else assert.ok(research.mediaGaps.some(gap=>(research.places.find(p=>p.id===gap.id)?.mergeInto||gap.id)===id),'missing screen image must have an explicit research result');
    assert.equal(presentPlace(place,false,spoilers).name,place.name);
  }
});

test('original Amoeba, Echo Park El Compadre and Irving’s home retain the researched site and uncertainty',()=>{
  const amoeba=get(840),compadre=get(859),irving=get(858),office=get(842);
  assert.match(amoeba.address,/6400 Sunset/);assert.ok(amoeba.coordinates[1]<34.10,'Not the later Hollywood Boulevard store');
  assert.match(compadre.address,/1449 West Sunset/);assert.ok(compadre.coordinates[0]>-118.27,'Echo Park, not the Hollywood branch');
  assert.equal(compadre.placement.kind,'filming-proxy');assert.match(compadre.placement.reason,/conflicting Hollywood address/);
  assert.equal(irving.placement.kind,'filming-proxy');assert.match(irving.placement.reason,/does not independently establish/);
  assert.match(irving.propertyLinks[0].url,/135529969_zpid/);assert.equal(irving.propertyLinks[0].price.amount,3772200);assert.equal(irving.propertyLinks[0].price.kind,'zestimate');
  assert.match(new URL(filmingSiteMapsUrl(irving)).searchParams.get('query'),/800 South Plymouth/);
  assert.match(office.name,/Howard Elias/);assert.equal(office.category,'work');assert.equal(data.places.find(p=>p.id===11).name,'J. F. Sebastian’s home');
});

test('season filtering keeps participants and dates specific, including Catalina’s New Year’s Eve opening',()=>{
  const at=(id,year)=>displayEntries(data.places.filter(p=>p.id===id),{...filter,time:time(year)})[0];
  assert.ok(at(854,2019));assert.equal(at(854,2017),undefined);
  assert.ok(at(840,2017));assert.equal(at(840,2020),undefined);
  assert.deepEqual(at(841,2015).appearances[0].characters.map(c=>c.name),['George Irving','Eddie Arceneaux']);
  assert.deepEqual(at(841,2017).appearances.find(a=>a.episodes.includes('S4E1 · Ask the Dust')).characters.map(c=>c.name),['Harry Bosch','Bradley Walker']);
  assert.equal(at(843,2018),undefined);
  const date=at(843,2019).appearances[0].story_time;
  assert.deepEqual([date.year,date.month,date.day],[2019,12,31]);
  assert.equal(at(843,2020),undefined,'The opening date is not its 2021 release year');
});

test('shared venues preserve other films, neutral links and existing spoiler-safe death behavior',()=>{
  for(const [id,title] of [[29,'L.A. Confidential'],[480,'La La Land']]){
    const original=displayEntries(data.places.filter(p=>p.id===id),{film:title})[0];
    assert.equal(original.media.screen.title,title);assert.notEqual(original.media.screen.src,get(id).media.screen?.src);
    assert.equal(get(id).appearances.length,1);assert.ok(get(id).media.place.src);
  }
  const links=createAtlasLinks(data,read('../research/link-slugs.json'));
  for(const id of ids){const state={...numericState(''),selected:id,film:'Bosch'};assert.deepEqual(links.readState(links.stateHash(state)),state);assert.doesNotMatch(links.stateHash(state),/place=/);}
  assert.deepEqual(entries.filter(p=>p.isDeath).map(p=>p.id),[-479,-803],'A bar or cemetery appearance alone does not invent deaths');
  for(const death of entries.filter(p=>p.isDeath))assert.equal(presentPlace(death,false,spoilers).name,REDACTED);
});
