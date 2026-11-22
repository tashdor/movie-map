import test from 'node:test';
import assert from 'node:assert/strict';
import {shiftTimeRange,dragTimeRange} from '../src/time-range.mjs';
const range={all:false,from:1960,to:1969,undated:true};

test('moving the selected window shifts both years equally without changing its width or other preferences',()=>{
  const before=structuredClone(range),next=shiftTimeRange(range,20);
  assert.deepEqual(next,{all:false,from:1980,to:1989,undated:true});
  assert.equal(next.to-next.from,range.to-range.from);assert.deepEqual(range,before);
  assert.deepEqual(shiftTimeRange(next,-20),range);
});

test('the entire window clamps at either timeline boundary while retaining its span',()=>{
  assert.deepEqual(shiftTimeRange(range,-1000),{...range,from:1930,to:1939});
  assert.deepEqual(shiftTimeRange(range,1000),{...range,from:2021,to:2030});
  const single={...range,from:2019,to:2019};
  assert.deepEqual(shiftTimeRange(single,-10),{...single,from:2009,to:2009});
  assert.deepEqual(shiftTimeRange({all:true,from:1970,to:1979,undated:false},50),{all:true,from:1930,to:2030,undated:false});
});

test('pointer dragging uses the original window and ruler width, avoiding accumulated movement and handling invalid layout safely',()=>{
  assert.deepEqual(dragTimeRange(range,100,200,500),shiftTimeRange(range,20));
  assert.deepEqual(dragTimeRange(range,100,103,500),shiftTimeRange(range,1));
  assert.equal(dragTimeRange(range,100,10000,500).to,2030);
  assert.deepEqual(dragTimeRange(range,100,110,500),shiftTimeRange(range,2),'Reversing uses the initial drag snapshot rather than the last clamped range');
  for(const width of [0,-1,NaN,Infinity])assert.strictEqual(dragTimeRange(range,0,100,width),range);
  assert.deepEqual(shiftTimeRange(range,NaN),range);
});
