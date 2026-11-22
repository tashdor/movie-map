// Let the pointer cross the small gap into a card without leaving stale cards behind.
export function hoverPopover(open, close, timers=globalThis) {
  let pending, destroyed=false, pinned=false;
  const cancel=()=>{if(pending!==undefined)timers.clearTimeout(pending);pending=undefined;};
  return {
    enter(event){if(destroyed||event.pointerType==='touch'||(event.buttons&1))return;cancel();open();},
    leave(){if(destroyed||pinned)return;cancel();pending=timers.setTimeout(()=>{pending=undefined;if(!destroyed)close();},160);},
    pin(){if(destroyed)return;cancel();pinned=true;open();},
    reset(){cancel();pinned=false;},
    cancel,
    destroy(){cancel();destroyed=true;close();},
  };
}

export function markerPressAction({pointerType='',detail=0,mobile=false,previewOpen=false,shared=false}){
  if(shared)return 'choices';
  const touch=pointerType==='touch'||pointerType==='pen';
  return (touch||mobile&&detail>0)&&!previewOpen?'preview':'select';
}
