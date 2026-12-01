(() => {
  const $ = id => document.getElementById(id);
  const track=$("scroll-track"), canvas=$("stage"), opening=$("opening"), credit=$("credit");
  const chapters=[...document.querySelectorAll("[data-frame]")];
  const anchors=chapters.map(b=>Number(b.dataset.frame));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const end=window.SHOT.end;
  const introText="A research story about robot hands and the geometry of touch.";
  const reply="Different joints. A shared geometry. Follow the motion of the hand and the object.";
  let drawScene=null, frame=1, active=0, auto=null, pending=false, atEnd=false;
  const film=$("film");
  let filmReady=false, seekFrame=91;
  // Assign only after the approved 91–424 clip exists. The intro is HTML.
  const approvedFilm=document.querySelector('meta[name="paper-film"]')?.content;
  function syncFilm(){
    if(!filmReady||film.seeking||!Number.isFinite(film.duration))return;
    const time=clamp((seekFrame-91)/24,0,Math.max(0,film.duration-1/24));
    if(Math.abs(film.currentTime-time)>1/48)film.currentTime=time;
  }
  if(approvedFilm){
    film.addEventListener("loadeddata",()=>{filmReady=true;paint();});
    film.addEventListener("seeked",syncFilm);
    film.addEventListener("error",()=>{filmReady=false;paint();});
    film.src=approvedFilm;film.preload="auto";
  }
  const distance=()=>Math.max(1,track.offsetHeight-innerHeight);
  function go(f){window.scrollTo({top:(f-1)/(end-1)*distance(),behavior:"instant"});}
  function pause(){
    if(auto)cancelAnimationFrame(auto.id);
    auto=null;
    $("begin-label").textContent=frame<2?"Begin story":"Continue story";
  }
  function chapter(i){pause();go(anchors[clamp(i,0,3)]);}
  function play(){
    if(auto){pause();return;}
    if(reduced.matches){chapter(1);return;}
    const start=performance.now(),from=frame;
    auto={id:0};
    $("begin-label").textContent="Pause";
    function tick(now){
      if(!auto)return;
      const f=Math.min(224,from+(now-start)*24/1000);
      go(f);
      if(f<224)auto.id=requestAnimationFrame(tick);else pause();
    }
    auto.id=requestAnimationFrame(tick);
  }
  const inkCanvas=document.createElement("canvas");
  inkCanvas.style.cssText="position:absolute;inset:0;width:100%;height:100%";
  $("fallback").append(inkCanvas);
  const paths=new Map();
  function drawFlatInk(f,cam){
    // From the reading hold onward the camera is aligned to the paper. A
    // projected pair of local tangents keeps the 2D fallback's glyphs legible.
    const w=inkCanvas.clientWidth,h=inkCanvas.clientHeight;
    if(inkCanvas.width!==w||inkCanvas.height!==h){inkCanvas.width=w;inkCanvas.height=h;}
    const ctx=inkCanvas.getContext("2d"),angle=cam[4]*Math.PI/180;
    ctx.resetTransform();ctx.clearRect(0,0,w,h);
    if(!w||!h)return;
    function project(x,y,z){
      const dy=y-cam[1],dz=z-cam[2];
      const depth=cam[3]+Math.sin(angle)*dy-Math.cos(angle)*dz;
      if(depth<.001)return null;
      const scale=w*1.25/depth;
      return [w/2+(x-cam[0])*scale,h/2-(Math.cos(angle)*dy+Math.sin(angle)*dz)*scale];
    }
    for(const g of window.SHOT.ink){
      const t=clamp((f-g.start)/(g.end-g.start),0,1)**2;
      const gx=g.x/306-1,gy=(396-g.y)/306;
      const [tx,ty]=window.SHOT.target;
      const x=gx+((gx-tx)*.36+g.drift)*t,y=gy+(gy-ty)*.34*t,z=.01248+g.rise*t;
      const p=project(x,y,z);
      if(!p||p[0]<-w*.3||p[0]>w*1.3||p[1]<-h*.3||p[1]>h*1.3)continue;
      const yaw=g.yaw+g.turn*t*.38,sz=g.size/306;
      const a=project(x+sz*Math.cos(yaw),y+sz*Math.sin(yaw),z-sz*Math.sin(g.turn*t));
      const b=project(x-sz*Math.sin(yaw),y+sz*Math.cos(yaw),z+sz*Math.sin(g.turn*t*.63));
      if(!a||!b)continue;
      const outline=window.SHOT.outlines[g.key];
      if(!paths.has(g.key))paths.set(g.key,new Path2D(outline.path));
      ctx.setTransform(a[0]-p[0],a[1]-p[1],b[0]-p[0],b[1]-p[1],p[0],p[1]);
      ctx.fillStyle=outline.color;ctx.fill(paths.get(g.key));
    }
  }
  function fallback(f){
    const img=$("fallback").firstElementChild;
    $("fallback").hidden=false;
    inkCanvas.hidden=f<300;
    if(f<91){if(!img.src.endsWith("page.png"))img.src="assets/page.png";img.style.cssText="";img.style.transform="translate(-50%,-50%) perspective(700px) rotateX(10deg) rotateZ(-80deg)";return;}
    const cam=window.PaperScene.sample(window.SHOT.camera,f,4);
    const sheet=window.PaperScene.sample(window.SHOT.sheet,f);
    const yaw=window.PaperScene.sample(window.SHOT.cameraTurn,f)[0];
    img.style.rotate="";
    if(f>=300)drawFlatInk(f,cam);
    if(f>358){
      if(!img.src.endsWith("macro.jpg"))img.src="assets/macro.jpg";
      img.style.cssText="left:0;top:0;width:100%;height:100%;object-fit:cover;transform:none";
      return;
    }
    const texture=f<300?"page.png":"lifted.png";
    if(!img.src.endsWith(texture))img.src="assets/"+texture;
    const wide=250/cam[3];
    img.style.width=wide+"%";img.style.left=(50+(sheet[0]-cam[0])*wide/2)+"%";
    img.style.top="calc(50% + "+((cam[1]-sheet[1])*wide/2)+"vw - "+Math.max(0,sheet[2]-.012)*14+"vh)";
    img.style.height="auto";img.style.transform="translate(-50%,-50%) perspective(1000px) rotateX("+(-cam[4]+sheet[3])+"deg) rotateZ("+(yaw-sheet[5])+"deg)";
  }
  function paint(){
    pending=false;
    frame=clamp(1+scrollY/distance()*(end-1),1,end);
    if(frame<1.25)frame=1;
    const finished=frame>=end-.15;
    if(finished&&!atEnd)window.dispatchEvent(new CustomEvent("paperstory:end",{detail:{frame:end}}));
    atEnd=finished;
    // Reduced motion offers four still compositions, with no spatial tween.
    const f=reduced.matches?(frame<90?1:frame<260?224:frame<334?288:408):frame;
    const introOpacity=clamp((97-f)/8,0,1);
    opening.style.opacity=introOpacity;credit.style.opacity=introOpacity;
    opening.inert=introOpacity<.01;opening.style.visibility=introOpacity?"visible":"hidden";
    credit.hidden=!introOpacity;
    if(f<42){
      $("answer").textContent=introText;
      if(!auto)$("begin-label").textContent="Begin story";
    }else if(f<100){
      $("answer").textContent=reply.slice(0,clamp(Math.floor((f-42)*2.2),0,reply.length));
    }
    active=f<98?0:f<259?1:f<315?2:3;
    chapters.forEach((btn,i)=>{
      if(i===active)btn.setAttribute("aria-current","step");else btn.removeAttribute("aria-current");
      btn.style.setProperty("--fill",i<=active?"100%":"0%");
    });
    $("back").disabled=active===0;
    $("next").disabled=active===3&&frame>=407.8;
    $("reading-caption").hidden=!(f>=276&&f<=307);
    $("scroll-cue").hidden=!(f>=217&&f<=242);
    const showFilm=filmReady&&f>=91;
    film.hidden=!showFilm;
    if(showFilm){seekFrame=f;syncFilm();}
    if(!showFilm){
      if(drawScene)drawScene(f);
      else fallback(f);
    }
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(paint);}}
  chapters.forEach((b,i)=>b.addEventListener("click",()=>chapter(i)));
  $("home").onclick=()=>chapter(0);$("begin").onclick=play;
  $("back").onclick=()=>chapter(active-1);
  $("next").onclick=()=>active===0?chapter(1):chapter(active+1);
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==="Escape"){pause();return;}
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
      e.preventDefault();chapter(active+(e.key==="ArrowRight"?1:-1));return;
    }
    if(["PageDown","PageUp","Home","End","ArrowDown","ArrowUp"," "].includes(e.key))pause();
  });
  for(const event of ["wheel","touchstart","pointerdown"])window.addEventListener(event,e=>{
    if(!e.target.closest("#begin"))pause();
  },{passive:true});
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",schedule);reduced.addEventListener("change",schedule);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();drawScene=null;canvas.hidden=true;paint();});
  async function boot(){
    try{
      drawScene=await window.PaperScene.init(canvas);
      canvas.hidden=false;$("fallback").hidden=true;
    }catch(err){console.warn("Static paper preview:",err);canvas.hidden=true;}
    paint();
  }
  canvas.addEventListener("webglcontextrestored",boot);
  paint();boot();
})();
