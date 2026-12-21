(() => {
  const hero=document.querySelector(".hero");
  if(!hero || !("requestAnimationFrame" in window))return;
  const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas=document.createElement("canvas");
  canvas.className="water-canvas";canvas.setAttribute("aria-hidden","true");
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)return;
  const image=new Image();
  let visible=true, ready=false, frame=0, last=0, w=0, h=0, scale=1, left=0, top=0, dpr=1;
  function resize(){
    const r=hero.getBoundingClientRect();
    w=Math.max(1,r.width);h=Math.max(1,r.height);
    dpr=Math.min(window.devicePixelRatio||1,1.35);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
    left=(w-image.naturalWidth*scale)*.5;
    top=(h-image.naturalHeight*scale)*.51;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function draw(time){
    frame=0;
    if(!ready || !visible || document.hidden || preference.matches)return;
    if(time-last>=33){
      last=time;
      const iw=image.naturalWidth, ih=image.naturalHeight, t=time*.001;
      ctx.drawImage(image,left,top,iw*scale,ih*scale);
      const px=x=>left+x*iw*scale, py=y=>top+y*ih*scale;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px(0),py(.445));ctx.lineTo(px(1),py(.445));
      [[1,.95],[.75,.83],[.5,.73],[.25,.625],[0,.575]].forEach(([x,y])=>ctx.lineTo(px(x),py(y)));
      ctx.closePath();ctx.clip();
      const horizon=Math.max(0,py(.445)), bottom=Math.min(h,py(.95));
      const strip=4;
      for(let y=horizon;y<bottom;y+=strip){
        const depth=Math.max(0,Math.min(1,(y-py(.445))/Math.max(1,ih*scale*.46)));
        const strength=Math.min(1,depth*8);
        const waveX=(Math.sin(y*.12-t*2.1)+.45*Math.sin(y*.24+t*1.3))*7*strength;
        const waveY=(Math.sin(y*.047-t*1.7)*5 + Math.sin(y*.085-t*1.5)*3 + .38*Math.sin(y*.17+t*.9)*3)*Math.pow(depth,.65)*strength;
        const rawX=(-left+waveX)/scale, rawY=(y-top+waveY)/scale;
        const sx=Math.max(0,rawX), sy=Math.max(0,rawY);
        const sw=Math.min(iw-sx,w/scale-(sx-rawX));
        const sh=Math.min(ih-sy,(strip+1)/scale-(sy-rawY));
        if(sw>0 && sh>0)ctx.drawImage(image,sx,sy,sw,sh,(sx-rawX)*scale,y+(sy-rawY)*scale,sw*scale,sh*scale);
      }
      ctx.restore();
    }
    frame=requestAnimationFrame(draw);
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
  }
  function start(){
    if(ready && visible && !document.hidden && !preference.matches && !frame){
      last=0;frame=requestAnimationFrame(draw);
    }
  }
  function update(){
    if(preference.matches){
      stop();hero.classList.remove("water-ready");return;
    }
    if(ready){
      resize();
      if(!canvas.isConnected)hero.prepend(canvas);
      hero.classList.add("water-ready");start();
    }
  }
  image.onload=()=>{ready=true;update();};
  image.src="assets/hero.jpg";
  window.addEventListener("resize",update,{passive:true});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else start();});
  if(preference.addEventListener)preference.addEventListener("change",update);
  if("IntersectionObserver" in window){
    new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible)start();else stop();
    }).observe(hero);
  }
})();
