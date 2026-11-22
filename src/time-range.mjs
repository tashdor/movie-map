export const FIRST_YEAR=1930,LAST_YEAR=2030;

export function shiftTimeRange(time,years){
  const from=time.all?FIRST_YEAR:time.from,to=time.all?LAST_YEAR:time.to;
  const delta=Math.max(FIRST_YEAR-from,Math.min(LAST_YEAR-to,Number.isFinite(years)?Math.round(years):0));
  const nextFrom=from+delta,nextTo=to+delta;
  return {...time,from:nextFrom,to:nextTo,all:nextFrom===FIRST_YEAR&&nextTo===LAST_YEAR};
}

export function dragTimeRange(time,startX,clientX,width){
  return width>0&&Number.isFinite(width)?shiftTimeRange(time,(clientX-startX)/width*(LAST_YEAR-FIRST_YEAR)):time;
}
