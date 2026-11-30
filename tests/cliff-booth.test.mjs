import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {displayEntries,filmingSiteMapsUrl,readState} from '../src/logic.mjs';
import {createAtlasLinks} from '../src/links.mjs';
import {countyContains} from '../src/geo.mjs';
import {filmTitle,imdbUrl} from '../src/films.mjs';
import {presentPlace} from '../src/spoilers.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../src/data/atlas.json'),research=read('../research/cliff-booth-locations.json');
const film='The Further Mis-Adventures of Cliff Booth',time=year=>({all:false,from:year,to:year,undated:false});
const entries=displayEntries(data.places,{film,laOnly:true,time:time(1977)}),get=id=>entries.find(p=>p.id===id);

test('Cliff Booth uses its 1977 story date, separate film identity and cited county locations',()=>{
  assert.equal(entries.length,7);assert.equal(entries.filter(p=>p.coordinates).length,6);
  assert.equal(filmTitle(film),film+' (2026)');assert.equal(imdbUrl(film),'https://www.imdb.com/title/tt36408401/');
  for(const year of [1969,1976,1978,2026])assert.equal(displayEntries(data.places,{film,time:time(year)}).length,0);
  const sources=new Set(data.sources.map(s=>s.id)),county=read('../public/la-county.geojson');
  for(const place of entries){
    assert.equal(place.appearances.length,1);assert.equal(place.appearances[0].story_time.certainty,'explicit');
    if(place.coordinates)assert.ok(countyContains(county,place.coordinates),place.name);
    for(const id of [...place.placement.sourceIds,...place.appearances[0].source_ids,...place.appearances[0].story_time.source_ids])assert.ok(sources.has(id),id);
  }
});

test('named story geography is kept separate from composite and relocated filming sites',()=>{
  const cinema=get(865),home=get(871);
  assert.match(cinema.placement.address,/7165 Beverly/);assert.ok(cinema.coordinates[0]<-118.34);
  assert.match(cinema.address,/5604 North Figueroa/);assert.ok(cinema.productionCoordinates[0]>-118.20);
  assert.equal(cinema.productionSites.length,2);
  assert.match(new URL(filmingSiteMapsUrl(cinema,cinema.productionSites[0])).searchParams.get('query'),/34\.108/);
  assert.equal(home.coordinates,null);assert.equal(home.placement.kind,'unknown');assert.match(home.placement.address,/Marina del Rey/);
  assert.match(home.placement.reason,/Long Beach is only the filming stand-in/);assert.match(home.productionSites[0].address,/Long Beach/);
  assert.deepEqual(home.placement.viewport,[[-118.466,33.969],[-118.432,33.992]]);
  for(const id of [867,868,869,870])assert.equal(get(id).placement.kind,'filming-proxy','Unverified story addresses must not become exact canon');
  assert.equal(displayEntries(data.places,{film,category:'death'}).length,0);
});

test('location-specific stills and real site photos retain provenance without substituting other films',()=>{
  const audit=read('../research/spoiler-audit.json');
  for(const place of entries){
    const safe=presentPlace(place,false,audit);assert.equal(safe.name,place.name);
    assert.ok(place.media.place.sourceUrl&&place.media.place.credit);
    for(const photo of [place.media.screen,place.media.place].filter(Boolean)){
      assert.ok(fs.statSync(new URL('../public/'+photo.src,import.meta.url)).size>1000);
      assert.ok(photo.sourceUrl&&photo.credit);
    }
    if(place.media.screen){assert.equal(place.media.screen.title,film);assert.ok(!safe.media.screen.redacted);}
    else assert.ok(research.mediaGaps.some(gap=>gap.id===place.id));
  }
  assert.equal(entries.filter(p=>p.media.screen).length,5);
});

test('new locations share readable links while Cliff’s 1969 places retain their own movie and dates',()=>{
  const links=createAtlasLinks(data,read('../research/link-slugs.json'));
  for(const place of entries){const state={...readState(''),selected:place.id,film};const hash=links.stateHash(state);assert.deepEqual(links.readState(hash),state);assert.doesNotMatch(hash,/place=/);}
  const older=displayEntries(data.places,{film:'Once Upon a Time in Hollywood',query:'Cliff Booth',time:time(1969)});
  assert.ok(older.length);assert.ok(older.every(p=>p.appearances.every(a=>a.title==='Once Upon a Time in Hollywood')));
  assert.equal(displayEntries(data.places,{film,query:'Cliff Booth',time:time(1969)}).length,0);
});
