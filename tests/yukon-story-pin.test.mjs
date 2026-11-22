import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {displayEntries,filmingSiteMapsUrl} from '../src/logic.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url)));
const data=read('../src/data/atlas.json'),audit=read('../research/yukon-story-pin.json');

test('Leon’s hotel has a labeled downtown estimate while keeping its fictional address, production site and 2019 story date distinct',()=>{
  const place=data.places.find(p=>p.id===13),time=year=>({all:false,from:year,to:year,undated:false});
  const [hotel]=displayEntries([place],{film:'Blade Runner',time:time(2019)});
  assert.deepEqual(hotel.coordinates,audit.coordinates);assert.notDeepEqual(hotel.coordinates,hotel.productionCoordinates);
  assert.equal(hotel.placement.kind,'inferred');assert.match(hotel.placement.address,/1187 Hunterwasser.*editorial estimate/);
  assert.match(hotel.placement.reason,/No real street or neighborhood is established/);
  assert.deepEqual(hotel.productionCoordinates,audit.retainedProductionCoordinates);
  assert.equal(hotel.address,audit.retainedFilmingAddress);
  const [lat,lon]=new URL(filmingSiteMapsUrl(hotel)).searchParams.get('query').split(',').map(Number);
  assert.deepEqual([lon,lat],hotel.productionCoordinates);
  assert.deepEqual(displayEntries([place],{film:'Blade Runner',time:time(1982)}),[]);
  const sourceIds=new Set(data.sources.map(s=>s.id));assert.ok(hotel.placement.sourceIds.every(s=>sourceIds.has(s)));
});
