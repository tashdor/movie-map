import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCardPosition} from '../src/map-card-position.mjs';

test('a map card uses either side of its pin when there is room',()=>{
  const viewport={width:1100,height:800},card={width:380,height:430};
  const right=mapCardPosition({x:300,y:400},viewport,card),left=mapCardPosition({x:800,y:400},viewport,card);
  assert.equal(right.left,326);assert.equal(left.left,394);
  assert.equal(right.top,185);assert.equal(left.top,185);
});

test('cards fit within short and narrow desktop maps and prefer available space above or below',()=>{
  for(const viewport of [{width:451,height:300},{width:720,height:500},{width:1600,height:1100}]){
    const card={width:Math.min(380,viewport.width-32),height:Math.min(510,viewport.height-32)};
    for(const x of [1,viewport.width/2,viewport.width-1])for(const y of [1,viewport.height/2,viewport.height-1]){
      const result=mapCardPosition({x,y},viewport,card);
      assert.ok(result.visible);assert.ok(result.left>=16&&result.left+card.width<=viewport.width-16);
      assert.ok(result.top>=16&&result.top+card.height<=viewport.height-16);
    }
  }
  const viewport={width:451,height:900},card={width:380,height:300};
  assert.equal(mapCardPosition({x:225,y:600},viewport,card).top,274);
  assert.equal(mapCardPosition({x:225,y:120},viewport,card).top,146);
});

test('panning the selected pin outside the map hides its card until it comes back',()=>{
  const viewport={width:900,height:700},card={width:380,height:430};
  for(const point of [{x:-1,y:200},{x:901,y:200},{x:400,y:-1},{x:400,y:701}])assert.equal(mapCardPosition(point,viewport,card).visible,false);
  assert.equal(mapCardPosition({x:450,y:350},viewport,card).visible,true);
});
