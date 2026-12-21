"use strict";
(() => {
  const menu = $("menu");
  function expand(open) {
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "Close" : "Menu";
  }
  menu.onclick = () => expand(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", e => { if (e.target !== menu) expand(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") expand(false); });

  const canvas = $("impact"), ctx = canvas.getContext("2d", {alpha:false});
  const signal = $("signal"), graph = signal.getContext("2d");
  const grab = $("grab");
  const slider = $("cursor"), sound = $("soundToggle"), toggle = $("motionToggle");
  const track = $("bounceAudio");
  track.src = video.src;
  const launch=.24;
  let w,h,dpr,cx,floor,radius,compact,t=launch,origin,request,visible=false;
  let dragging=false, lastDraw=0;
  let running = !reduced, audible = false, hover = 0, tilt = 0;
  const tau = Math.PI*2;
  const clamp = x => Math.min(1,Math.max(0,x));
  let seed = 912;
  function rand() {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed/4294967296;
  }

  // Rasterize the lit hemisphere once. Its spin axis points toward the viewer.
  function basketball() {
    const layer = document.createElement("canvas"), g = layer.getContext("2d");
    const size = 1000;
    layer.width=layer.height=size;
    const pixels = g.createImageData(size,size);
    for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
      const x=i/500-1,y=j/500-1,zz=1-x*x-y*y;
      if (zz<0) continue;
      const z=Math.sqrt(zz),a=.95*x+.312*z,b=.95*z-.312*x;
      const u=.96*y-.28*b;
      const seam = Math.min(Math.abs(a),Math.abs(u),Math.abs(Math.abs(a)-.46-.53*u*u));
      const light = clamp(-.52*x-.72*y+.39*z);
      const edge = (1-z)**3;
      const grain=rand();
      const pebbles=.5+.5*Math.cos(172*Math.asin(y))*Math.cos(172*Math.atan2(x,z));
      const highlight = Math.pow(light,12);
      const back = .32+.68*clamp(.5+.6*x+.2*y);
      const flame=(.07+.66*light+.23*highlight+edge*back*2.3+.19*clamp(x+y))*(.65+.33*pebbles+.32*grain);
      const fleck=grain**23*(.52+light*1.25)+rand()**160*1.8;
      const depth=clamp((seam-.012)*130);
      const rim=.43*Math.exp(-(((seam-.022)*340)**2));
      const value = (.024+depth*(flame+fleck)+rim*(light+.13)) + edge*.23;
      const off = 4*(j*size+i);
      pixels.data[off]=Math.min(255,value*365);
      pixels.data[off+1]=value*101+86*value**2;
      pixels.data[off+2]=value*27+68*value**2;
      pixels.data[off+3]=255;
    }
    g.putImageData(pixels,0,0);
    g.globalCompositeOperation="lighter";
    for(let i=0;i<33000;i++) {
      const a=tau*rand(), d=Math.sqrt(rand()),x=d*Math.cos(a),y=d*Math.sin(a);
      const s=.8+rand()**6*3.1;
      g.fillStyle=rand()<.78?"#ff5f13":"#ffcf92";
      g.globalAlpha=rand()**3*(.23+.52*d**5);
      g.fillRect(500+x*500,500+y*500,s,s);
    }
    return layer;
  }
  const sphere=basketball();
  const dust=Array.from({length:3600},()=>[rand(),rand(),rand(),rand()]);
  const sparks=Array.from({length:620},()=>[rand()*2-1,rand(),rand(),rand()]);
  // Detect isolated peaks in the actual generated basketball soundtrack.
  const hits=[];
  ball.wave.forEach((amp,i)=>{
    const time=i/ball.wave.length*lengthSeconds;
    if(amp>46 && (!hits.length || time-hits.at(-1)>.25)) hits.push(time);
  });
  function haze(x,y,rx,ry,color,opacity) {
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color);glow.addColorStop(1,"transparent");
    ctx.fillStyle=glow;ctx.globalAlpha=opacity;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function paintSignal() {
    const W=signal.width,H=signal.height,f=t/lengthSeconds;
    graph.clearRect(0,0,W,H);
    const N=Math.min(ball.wave.length, Math.floor(W/dpr/3));
    for(let i=0;i<N;i++) {
      let peak=0;
      for(let j=Math.floor(i*ball.wave.length/N);j<(i+1)*ball.wave.length/N;j++) peak=Math.max(peak,ball.wave[j]);
      const size=H*(.08+.86*Math.sqrt(peak/100));
      graph.fillStyle=i/N<=f?"#ff8c54":"#99928f";
      graph.fillRect(i*W/N,(H-size)/2,Math.max(1.4*dpr,W/N*.48),size);
    }
    graph.fillStyle="#fff";graph.fillRect(f*(W-2*dpr),0,2*dpr,H);
    slider.value=Math.round(f*1000);
    slider.setAttribute("aria-valuetext",t.toFixed(2)+" seconds");
    $("clock").textContent=t.toFixed(2)+" / 5.17";
  }
  function draw() {
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    ctx.fillStyle="#080808";ctx.fillRect(0,0,w,h);
    const time=t/lengthSeconds*tau;
    const step=hits.filter(at=>at<=t).length;
    const age=t-(hits[step-1]??(hits.at(-1)-lengthSeconds));
    // Join the final bounce to the first drop without a position jump.
    let lift;
    if (step === 0) {
      lift = t<launch ? 1-((launch-t)/(launch+lengthSeconds-hits.at(-1)))**2 : 1-((t-launch)/(hits[0]-launch))**2;
    } else if (step === hits.length) {
      lift = 1-(1-clamp(age/(launch+lengthSeconds-hits.at(-1))))**2;
    } else {
      const interval = hits[step]-hits[step-1];
      lift = 1.052*age*(interval-age);
    }
    const shock=Math.exp(-age*6);
    const r=radius, x=cx+r*(.08*Math.sin(time-.8)+tilt*.14);
    const y=floor-r-r*lift*.84;
    const glow = .12+shock*.19;
    const glowY=floor-r*1.22;
    haze(x,glowY,r*2.7,r*2.38,"#772305",.47);
    haze(x,y,r*1.64,r*1.64,"#ff580b",.58);
    ctx.globalCompositeOperation="lighter";
    // A flowing field of fine threads trails the ball.
    for(let j=0;j<42;j++) {
      const f=j/41;
      ctx.beginPath();
      for(let i=0;i<=125;i++) {
        const q=i/125, dx=(q-.63)*5;
        const yy=glowY+r*((.28+.26*f)*Math.sin(dx*2.5+f*2+time)+.95*Math.sin(dx*1.48-f*1.5-time)*(.55+f*.23)+.17*Math.sin(dx*4+time*2+f*6)+.27);
        ctx.lineTo(x+dx*r,yy);
      }
      ctx.strokeStyle=j%7?"#ff6d29":"#ffd7a9";ctx.lineWidth=j%7 ? .57:.94;
      ctx.globalAlpha=j%7 ? .12:.33;ctx.stroke();
    }
    // Small luminous grains follow the long waves, dispersing at contact.
    ctx.fillStyle="#ff9352";
    for(const [a,b,c,d] of dust) {
      const dx=(a-.58)*4.9;
      const flow=.42*Math.sin(dx*2.5+1+time)+.84*Math.sin(dx*1.48-.75-time)+.16*Math.sin(dx*4+time*2+3);
      const dy=flow+.27+(b-.5)*(.3+c*c*1.14)*(1+shock);
      const size=.6+d**7*2.2;
      ctx.globalAlpha=(.35+c*.65)*(glow+d*.6);
      ctx.fillRect(x+dx*r,glowY+dy*r,size,size);
    }
    ctx.fillStyle="#ffb477";
    for(const [a,b,c,d] of dust) {
      const angle=a*tau+time*(b>.5?1:-1)*.14;
      const len=.94+b*b*2.28;
      const dx=Math.cos(angle)*len, dy=Math.sin(angle)*(.86+b*.83)*(.56+.52*d);
      const dx2=x+r*dx,dy2=glowY+r*(dy+.24*Math.sin(dx*2.62+time+b));
      const size=.45+c**5*2.05;
      ctx.globalAlpha=(.25+.75*Math.sin(time*2+d*51)**2)*(1-b*.67)*(.66+c*.55);
      ctx.fillRect(dx2,dy2,size,size);
    }
    // Elliptical projection of the contact plane and radial pressure fronts.
    haze(x,floor,r*2.2,r*.24,"#fa530d",.34+.6*shock);
    haze(x,floor,r*1.44,r*.05,"#ff9748",.24+.74*shock);
    for(let j=0;j<5;j++) {
      const u=age*1.25-j*.065;
      if(u<0||u>1)continue;
      ctx.globalAlpha=(1-u)**2*.83;
      ctx.strokeStyle=j?"#fa5d18":"#ffca82";ctx.lineWidth=j ? .8:1.8;
      ctx.beginPath();ctx.ellipse(x,floor,r*(.12+u*2.98),r*(.016+u*.35),0,0,tau);ctx.stroke();
    }
    for(const [a,b,c,d] of sparks) {
      const k=age*(1.1+d*.9);
      const xx=x+r*a*(.43+k*3), yy=floor-r*(k*b*2.36-2.88*k*k)+r*.08*a*c;
      ctx.fillStyle=b>.8?"#fff3ce":"#fe6e25";
      ctx.globalAlpha=.65*clamp(1-k*1.57);
      if(yy<floor+r*.09)ctx.fillRect(xx,yy,1+d*2,1+d*2);
      ctx.globalAlpha=.58*c*(1-Math.abs(a));
      ctx.fillRect(x+a*r*2.5,floor+(b-.5)*r*.27,c*3,1);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    grab.style.transform="translate("+(x-r)+"px,"+(y-r)+"px)";
    ctx.save();ctx.translate(x,y);ctx.rotate(-.6+time+tilt*.28);
    ctx.drawImage(sphere,-r,-r,r*2,r*2);ctx.restore();
    ctx.globalCompositeOperation="lighter";
    haze(x-r*.71,y-r*.70,r*.64,r*.50,"#ff7337",.5);
    haze(x+r*.65,y+r*.69,r*.75,r*.53,"#fe4605",.29+shock*.55);
    ctx.globalCompositeOperation="source-over";
    if (!compact) {
      const shade=ctx.createLinearGradient(w*.24,0,w*.61,0);
      shade.addColorStop(0,"#080808");shade.addColorStop(.53,"#080808d5");shade.addColorStop(1,"#08080800");
      ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    }
    if(compact) {
      const mask=ctx.createLinearGradient(0,floor,0,floor+49);
      mask.addColorStop(0,"#08080800");mask.addColorStop(1,"#080808");
      ctx.fillStyle=mask;ctx.fillRect(0,floor,w,h-floor);
    }
    paintSignal();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;compact=w<=720;
    dpr=Math.min(devicePixelRatio,1.6,2400/w);
    canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
    signal.width=signal.clientWidth*dpr;signal.height=signal.clientHeight*dpr;
    cx=compact?w*.5:w*.5+Math.min(w*.225,338);
    floor=compact?h-122:h*.756;
    const top=compact?document.querySelector(".resources").getBoundingClientRect().bottom-canvas.getBoundingClientRect().top+24:h*.054;
    radius=Math.max(1, Math.min(w*(compact ? .31 : .164),(floor-top)/2.84));
    grab.style.width=2*radius+"px";
    draw();
  }
  function buttons(){
    toggle.querySelector("use").setAttribute("href",running?"#pause":"#play");
    toggle.setAttribute("aria-label",running?"Pause animation":"Play animation");
    sound.querySelector("use").setAttribute("href",audible?"#sound":"#mute");
    sound.querySelector("span").textContent=audible?"Sound on":"Sound off";
    sound.setAttribute("aria-label",audible?"Mute basketball audio":"Enable basketball audio");
    sound.setAttribute("aria-pressed",audible);
  }
  function tick(now){
    if(!visible||!running||dragging)return;
    if (now-lastDraw<1000/65) {request=requestAnimationFrame(tick); return;}
    lastDraw=now;
    if (origin===undefined) origin=now-t*1000;
    t=audible?track.currentTime%lengthSeconds:((now-origin)/1000)%lengthSeconds;
    tilt+=(hover-tilt)*.07;
    draw();request=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(request);
    origin=undefined;buttons();
    if(visible&&running)request=requestAnimationFrame(tick);
  }
  function mute(){
    if(!audible)return;
    audible=false;track.pause();update();
  }
  function startAudio(){
    pauseOthers(track);
    track.currentTime=t;
    track.play().catch(error=>{ if (error.name!=="AbortError") mute(); });
  }
  sound.onclick=()=>{
    if(audible)return mute();
    running=audible=true;
    startAudio();update();
  };
  toggle.onclick=()=>{
    running=!running;
    if(!running)track.pause();else if(audible)startAudio();
    update();
  };
  slider.oninput=()=>{
    t=Number(slider.value)/1000*lengthSeconds;
    if(audible)track.currentTime=t;
    origin=undefined;draw();
  };
  // Dragging the ball scrubs the first fall. Release plays the generated clip
  // from that height, keeping the audible impact aligned to the animation.
  function liftTo(e) {
    const y=e.clientY-canvas.getBoundingClientRect().top;
    const height=clamp((floor-radius-y)/(.84*radius));
    t=launch+(hits[0]-launch)*Math.sqrt(1-height);
    draw();
  }
  grab.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    grab.setPointerCapture(e.pointerId);
    dragging=true;
    grab.classList.add("held");
    track.pause();
    liftTo(e);
  };
  grab.onpointermove=e=>{if(dragging&&grab.hasPointerCapture(e.pointerId))liftTo(e)};
  grab.onlostpointercapture=()=>{
    if(!dragging)return;
    dragging=false;
    grab.classList.remove("held");
    running=true;
    if(audible)startAudio();
    update();
  };
  document.addEventListener("mute-intro",mute);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)mute()});
  canvas.parentNode.onpointermove=e=>{hover=clamp(e.clientX/w)*2-1};
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible)mute();
    update();
  }).observe(canvas);
  resize();buttons();
})();
