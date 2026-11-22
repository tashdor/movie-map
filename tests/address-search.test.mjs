import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {addressMatches,createAddressLookup,ADDRESS_SEARCH_BOUNDS} from '../src/address-search.mjs';
import {exploredCounty} from '../src/geo.mjs';

const county=exploredCounty(JSON.parse(fs.readFileSync(new URL('../public/la-county.geojson',import.meta.url))));
const hall={type:'Feature',geometry:{type:'Point',coordinates:[-118.2429212,34.0536961]},properties:{name:'Los Angeles City Hall',housenumber:'200',street:'North Spring Street',city:'Los Angeles',postcode:'90012',type:'house'}};
const response=(features=[hall])=>({features});

test('address results retain the returned position, readable address and locality while rejecting outside-county and malformed matches',()=>{
  const outside={...hall,geometry:{type:'Point',coordinates:[-117.93,33.8]}};
  const invalid={...hall,geometry:{type:'Point',coordinates:['-118.24',null]}};
  const unnamed={...hall,properties:{}};
  const matches=addressMatches(response([outside,invalid,unnamed,hall,structuredClone(hall)]),county);
  assert.equal(matches.length,1);assert.equal(matches[0].label,'200 North Spring Street');
  assert.equal(matches[0].detail,'Los Angeles City Hall · Los Angeles · 90012');
  assert.deepEqual(matches[0].coordinates,hall.geometry.coordinates);assert.equal(matches[0].zoom,16);
  assert.deepEqual(addressMatches(response([hall]),null),[]);
  assert.throws(()=>addressMatches({error:'Bad query'},county),/Invalid address response/);
});

test('neighborhood and street searches use a wider camera than house addresses',()=>{
  const neighborhood={...hall,properties:{name:'Civic Center',city:'Los Angeles',type:'district'}};
  const street={...hall,properties:{name:'North Spring Street',type:'street'}};
  const [area,road]=addressMatches(response([neighborhood,street]),county);
  assert.equal(area.label,'Civic Center');assert.equal(area.zoom,12);
  assert.equal(road.label,'North Spring Street');assert.equal(road.zoom,14);
});

test('submitted searches are bounded to the L.A. area, omit credentials and reuse successful queries without another request',async()=>{
  const calls=[];
  const lookup=createAddressLookup({fetcher:async(url,options)=>{calls.push({url:new URL(url),options});return {ok:true,json:async()=>response()};}});
  assert.deepEqual(await lookup('  ',{county}),[]);assert.equal(calls.length,0);
  const first=await lookup('  200  North Spring Street  ',{county});
  assert.deepEqual(await lookup('200 north spring street',{county}),first);assert.equal(calls.length,1);
  assert.equal(calls[0].url.searchParams.get('q'),'200 North Spring Street');
  assert.equal(calls[0].url.searchParams.get('bbox'),ADDRESS_SEARCH_BOUNDS.join(','));
  assert.equal(calls[0].options.credentials,'omit');
});

test('failed and cancelled searches do not poison the cache or yield stale positions',async()=>{
  let calls=0;
  const lookup=createAddressLookup({fetcher:async()=>{calls++;return {ok:calls>1,json:async()=>response()};}});
  await assert.rejects(lookup('City Hall',{county}),/unavailable/);
  assert.equal((await lookup('City Hall',{county})).length,1);assert.equal(calls,2);
  const controller=new AbortController();let resolve;
  const delayed=createAddressLookup({fetcher:()=>new Promise(done=>{resolve=done;})});
  const pending=delayed('City Hall',{county,signal:controller.signal});controller.abort();
  resolve({ok:true,json:async()=>response()});
  await assert.rejects(pending,{name:'AbortError'});
});
