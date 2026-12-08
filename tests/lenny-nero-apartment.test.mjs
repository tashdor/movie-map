import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {addressReferenceLabel,displayEntries,filmingSiteMapsUrl,readState} from '../src/logic.mjs';
import {createAtlasLinks} from '../src/links.mjs';
import {presentPlace} from '../src/spoilers.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const data=read('../src/data/atlas.json'),evidence=read('../research/lenny-nero-apartment.json');
const time=year=>({all:false,from:year,to:year,undated:false});
const [home]=displayEntries(data.places.filter(p=>p.id===872),{film:'Strange Days',laOnly:true,time:time(1999)});

test('Lenny’s license ZIP is retained while maps use the street-address property, without a filming claim',()=>{
  assert.ok(home);assert.equal(home.name,'Lenny Nero’s apartment');
  assert.equal(home.placement.address,'539 N Sycamore Ave, Los Angeles, CA 90027');
  assert.equal(home.address,'539 N Sycamore Ave, Los Angeles, CA 90036');
  assert.deepEqual(home.coordinates,evidence.evidence.geocode.coordinates);
  assert.ok(home.coordinates[1]>34.08&&home.coordinates[1]<34.083,'Pin belongs on the Sycamore block, not in the 90027 postal area');
  assert.equal(home.placement.kind,'canonical-address');assert.equal(home.productionCoordinates,undefined);
  assert.equal(home.addressScope,'story-address');assert.equal(addressReferenceLabel(home.addressScope),'Property at story address');
  assert.equal(addressReferenceLabel(undefined),'Filming site');
  assert.equal(new URL(filmingSiteMapsUrl(home)).searchParams.get('query'),home.address);
  assert.equal(home.propertyLinks[0].scope,'story-address');assert.match(home.propertyLinks[0].url,/539-n-sycamore-ave/);
  assert.match(evidence.evidence.origin,/User’s observation/);assert.match(home.placement.reason,/filming site has not been established/);
});

test('the apartment belongs to Lenny in December 1999, has credited photos and preserves ordinary spoiler-safe links',()=>{
  assert.deepEqual(home.people,['Lenny Nero']);assert.equal(home.appearances[0].story_time.month,12);
  for(const year of [1995,1998,2000])assert.equal(displayEntries([data.places.find(p=>p.id===872)],{film:'Strange Days',time:time(year)}).length,0);
  assert.equal(displayEntries([home],{category:'death'}).length,0);
  const safe=presentPlace(home,false,read('../research/spoiler-audit.json'));
  assert.equal(safe.name,home.name);assert.ok(!safe.media.screen.redacted);
  assert.equal(home.media.screen.title,'Strange Days');assert.match(home.media.place.caption,/Property at story address/);
  for(const photo of [home.media.screen,home.media.place]){
    assert.ok(photo.credit&&photo.sourceUrl);assert.ok(fs.statSync(new URL('../public/'+photo.src,import.meta.url)).size>1000);
  }
  const links=createAtlasLinks(data,read('../research/link-slugs.json')),state={...readState(''),selected:872,film:'Strange Days'};
  assert.match(links.stateHash(state),/lenny-neros-apartment/);assert.deepEqual(links.readState(links.stateHash(state)),state);
});
