import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {displayEntries,filmingSiteMapsUrl,readState} from '../src/logic.mjs';
import {createAtlasLinks} from '../src/links.mjs';
import {presentPlace} from '../src/spoilers.mjs';
import {deathHeatmapData} from '../src/danger-layer.ts';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../src/data/atlas.json'),research=read('../research/t2-nightmare.json');
const film='Terminator 2: Judgment Day',time=year=>({all:false,from:year,to:year,undated:false});
const [place]=displayEntries(data.places.filter(p=>p.id===873),{film,laOnly:true,time:time(1995)});

test('Sarah’s nightmare uses the former Elysian Park playground site in the 1995 story',()=>{
  assert.ok(place);assert.equal(place.category,'event');assert.deepEqual(place.people,['Sarah Connor']);
  assert.match(place.address,/Buena Vista Hill, Park Road, Elysian Park/);
  assert.deepEqual(place.coordinates,[-(118+14/60+23.4/3600),34+4/60+56.8/3600]);
  assert.deepEqual(place.productionCoordinates,place.coordinates);assert.equal(place.placement.kind,'screen');
  assert.match(place.placement.reason,/temporary film construction/);assert.match(place.placement.reason,/removed/);
  assert.equal(new URL(filmingSiteMapsUrl(place)).searchParams.get('query'),`${place.coordinates[1]},${place.coordinates[0]}`);
  for(const year of [1991,1997,2029])assert.equal(displayEntries([research.places[0]],{film,time:time(year)}).length,0);
  const ids=new Set(data.sources.map(s=>s.id));
  for(const id of [...place.placement.sourceIds,...place.appearances[0].source_ids,...place.appearances[0].story_time.source_ids])assert.ok(ids.has(id),id);
});

test('an intact playground frame stays visible, and imagined casualties create no death marker or hotspot',()=>{
  assert.deepEqual(place.deaths,[]);assert.equal(displayEntries([place],{film,category:'death'}).length,0);
  assert.deepEqual(deathHeatmapData([place],{film}).features,[]);
  const safe=presentPlace(place,false,read('../research/spoiler-audit.json'));
  assert.equal(safe.name,place.name);assert.ok(!safe.media.screen.redacted);assert.equal(place.media.screen.title,film);
  assert.equal(place.media.place.date,'2022');
  for(const photo of [place.media.screen,place.media.place]){
    assert.ok(photo.sourceUrl&&photo.credit);assert.ok(fs.statSync(new URL('../public/'+photo.src,import.meta.url)).size>1000);
  }
  const links=createAtlasLinks(data,read('../research/link-slugs.json')),state={...readState(''),selected:873,film};
  assert.match(links.stateHash(state),/sarahs-nightmare-elysian-park/);assert.deepEqual(links.readState(links.stateHash(state)),state);
});
