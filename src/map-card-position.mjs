export function mapCardPosition(point,viewport,card,margin=16,gap=26){
  const width=Math.min(card.width,viewport.width-margin*2),height=Math.min(card.height,viewport.height-margin*2);
  const clamp=(value,max)=>Math.max(margin,Math.min(max-margin,value));
  let left,top;
  if(point.x+gap+width<=viewport.width-margin){left=point.x+gap;top=point.y-height/2;}
  else if(point.x-gap-width>=margin){left=point.x-gap-width;top=point.y-height/2;}
  else{
    left=point.x-width/2;
    top=point.y-gap-height>=margin?point.y-gap-height:point.y+gap+height<=viewport.height-margin?point.y+gap:point.y-height/2;
  }
  return {left:clamp(left,viewport.width-width),top:clamp(top,viewport.height-height),visible:point.x>=0&&point.x<=viewport.width&&point.y>=0&&point.y<=viewport.height};
}
