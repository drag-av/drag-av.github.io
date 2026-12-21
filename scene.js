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

  // Mark the navigation link of the section being read.
  const anchors = [...document.querySelectorAll("#links a")];
  const targets = anchors.map(a => document.querySelector(a.hash));
  function mark() {
    const line = innerHeight * .4;
    let active = -1;
    targets.forEach((el, i) => { if (el.getBoundingClientRect().top <= line) active = i; });
    anchors.forEach((a, i) => i === active ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
  }
  addEventListener("scroll", mark, {passive:true});
  mark();

  const takes = [
    ["roll_ship_l","Icebreaker","Drag across the ship to roll the camera"],
    ["multi_balloons_xl","Balloons","Drag to move the balloons past each other"],
    ["obj_heli_fly","Takeoff","Drag up to lift the helicopter"],
    ["snd_drum","Snare","Tap the drum to play a hit with sound"]
  ];
  const hero=$("heroVideo"), stage=$("projection"), slider=$("cursor");
  const signal=$("signal"), chart=signal.getContext("2d");
  const ink=$("trails").getContext("2d");
  const start=$("motionToggle"), speaker=$("soundToggle");
  const clamp=v=>Math.max(0,Math.min(1,v));
  let current=0,mode="flow",visible=false,drag=null,raf,dirty=true,lastPaint=-1;
  let position=[-2,-2],pointer=[-2,-2],force=0;
  let resume=!reduced,burst=0,stopAt=null,pendingSeek=null;
  const pulses=[];
  const drum=motion.snd_drum.wave;
  const strikes=drum.flatMap((a,i)=>a>45&&drum[i-1]<=45?[i/drum.length*lengthSeconds]:[]);
  let previousBeat=-1;
  const data=()=>motion[takes[current][0]];

  // Sample the generated frame directly on the GPU. Each grain keeps a stable
  // texture coordinate so its motion stays coherent between video frames.
  function renderer(canvas) {
    const gl=canvas.getContext("webgl2",{alpha:true,antialias:false,premultipliedAlpha:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function compile(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,"#version 300 es\nprecision highp float;\n"+source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    compile(gl.VERTEX_SHADER,`
      uniform sampler2D image;
      uniform vec4 mouse;
      uniform vec4 params;
      uniform vec2 grid;
      out vec4 color;
      float hash(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      void main(){
        float i=float(gl_VertexID);
        vec2 cell=vec2(mod(i,grid.x),floor(i/grid.x));
        vec2 uv=(cell+.5)/grid;
        vec3 v=texture(image,uv).rgb;
        vec2 noise=vec2(hash(cell),hash(cell+19.31));
        float z=hash(cell-37.85);
        float time=params.x, amp=params.y, flash=params.z;
        vec2 p=uv-.5;
        float d=length(p*vec2(2.08,1.9));
        float rim=smoothstep(.19,.96,d);
        float strays=pow(z,7.);
        float range=1.-smoothstep(.59,1.15,d);
        vec2 delta=(uv-mouse.xy)*vec2(1.83,1.);
        float radius=length(delta);
        float ripple=exp(-radius*radius*26.)*mouse.z;
        vec2 curl=vec2(sin(19.*uv.y+time*1.6+z*3.),cos(14.*uv.x+time+z*3.));
        vec2 drift=(noise-.5)*(.018+.17*strays)+curl*(.018+.048*strays);
        drift.x-=.22*strays;
        drift.y+=.05*sin(6.*p.x+time+z*2.3)+.08*cos(11.*p.x+z+time)*strays;
        drift*=.65+.35*sin(9.*p.y+time);
        vec2 q=p+drift*(rim+.46*flash)*(.85+amp*.36);
        q+=(vec2(-delta.y,delta.x)*.72+delta*.41+(noise-.5)*.17)*ripple;
        q+=p*flash*(.08+.22*strays);
        float luma=dot(v,vec3(.25,.62,.13));
        float ice=smoothstep(.05,.64,luma);
        vec3 tint=mix(vec3(.15,.42,.84),vec3(.82,.97,1.),ice);
        if(mouse.w>0.)tint=mix(vec3(.99,.19,.035),vec3(1.,.8,.43),ice);
        vec3 base=mix(vec3(luma),v,1.45);
        float sweep=exp(-pow(abs((uv.x-.5)-.34*sin(time*1.215)+.1*p.y)*12.,2.));
        vec3 rgb=mix(base,tint,clamp(.08+rim*.32+strays*.14+ripple*.32,0.,1.));
        rgb+=tint*(.06+strays*.1+sweep*.2);
        float light=.36+z*.78+pow(noise.y,13.)*.9;
        float alpha=range*clamp(.07+rim*.85+ripple*1.4+flash*.9+sweep*.16,0.,1.);
        alpha*=smoothstep(-.48,-.19,q.x)*(1.-smoothstep(.34,.5,abs(q.y)));
        color=vec4(rgb*light*(1.+amp*.3),alpha);
        gl_Position=vec4(q.x*2.,-q.y*2.,0.,1.);
        gl_PointSize=params.w*(.42+.49*z+strays*.35+flash*.37+ripple*.76);
      }`);
    compile(gl.FRAGMENT_SHADER,`
      in vec4 color;
      out vec4 outColor;
      void main(){
        float d=length(gl_PointCoord-.5);
        outColor=vec4(color.rgb,color.a*(1.-smoothstep(.24,.5,d)));
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const uniforms=["grid","mouse","params"].map(key=>gl.getUniformLocation(program,key));
    let last=-1;
    return (time,amp,flash)=>{
      if (hero.readyState<2||hero.seeking||gl.isContextLost())return;
      if (last!==hero.currentTime||dirty) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,hero);
        last=hero.currentTime;
      }
      const nx=canvas.width>980?524:344,ny=Math.round(nx*6/11);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms[0],nx,ny);
      gl.uniform4f(uniforms[1],position[0],position[1],force,current%2);
      gl.uniform4f(uniforms[2],time,amp,flash,canvas.width/nx*1.08);
      gl.drawArrays(gl.POINTS,0,nx*ny);
    };
  }
  let grains;
  function init(){
    try{grains=renderer($("particles"));}catch{grains=null}
    stage.classList.toggle("ready",!!grains);
  }
  init();
  $("particles").onwebglcontextlost=e=>{e.preventDefault();grains=null;stage.classList.remove("ready")};
  $("particles").onwebglcontextrestored=()=>{init();request()};

  function layout(){
    const mobile=innerWidth<=720;
    const box=stage.parentNode.getBoundingClientRect();
    const reel=document.querySelector(".reel").getBoundingClientRect();
    const controls=document.querySelector(".switcher");
    let top=mobile?document.querySelector(".resources").getBoundingClientRect().bottom-box.top+8:0;
    const bottom=mobile?reel.top-box.top-controls.offsetHeight-12:reel.top-box.top-10;
    controls.style.bottom=mobile?(box.bottom-reel.top+8)+"px":"";
    const available=bottom-top;
    let width=Math.min(box.width*(mobile?1.20:.76),available*11/6);
    const center=mobile?box.width/2:box.width/2+Math.min(box.width*.222,337);
    if(mode!=="flow"){
      top+=mobile?0:76;
      width=Math.min(box.width*(mobile ? .94 : .485), (bottom-top)*11/6,720);
    }
    const height=width*6/11;
    Object.assign(stage.style,{width:width+"px",height:height+"px",left:(center-width/2)+"px",top:(top+(bottom-top-height)/2)+"px"});
    const scale=Math.min(devicePixelRatio,1.65,1650/width);
    $("particles").width=width*scale;
    $("particles").height=height*scale;
    signal.width=signal.clientWidth*2;signal.height=signal.clientHeight*2;
    dirty=true;request();
  }
  function waveform(f){
    const bars=data().wave,W=signal.width,H=signal.height;
    chart.clearRect(0,0,W,H);
    const n=Math.min(bars.length,Math.floor(W/6));
    for(let i=0;i<n;i++){
      let v=0;
      for(let j=Math.floor(i*bars.length/n);j<(i+1)*bars.length/n;j++)v=Math.max(v,bars[j]);
      let size=(.055+v*.0086)*H;
      chart.fillStyle=i/n<f?"#ff8956":"#857e79";
      chart.fillRect(W*i/n,(H-size)/2,Math.max(3,W/n*.51),size);
    }
    chart.fillStyle="white";chart.fillRect(f*(W-4),0,4,H);
    slider.value=Math.round(f*1000);
    const stamp=(f*lengthSeconds).toFixed(2);
    slider.setAttribute("aria-valuetext",stamp+" seconds");
    $("clock").textContent=stamp+" / 5.17";
  }
  // A brief wave travels outward from each touch or recorded drum onset.
  function pulse(x,y){
    if(reduced||mode!=="flow")return;
    if(pulses.length>=5)pulses.shift();
    pulses.push({x:704*x,y:384*y,start:performance.now()});
    request();
  }
  function drawPulses(now){
    while(pulses.length && now-pulses[0].start>810)pulses.shift();
    if(!pulses.length||mode!=="flow")return;
    ink.save();
    ink.globalCompositeOperation="lighter";
    for(const hit of pulses){
      const age=clamp((now-hit.start)/810),radius=140*(1-(1-age)**2);
      ink.strokeStyle=ink.fillStyle=current%2?"#ffb467":"#93ecff";
      ink.globalAlpha=.78*(1-age)**2;
      ink.lineWidth=1.2;
      ink.beginPath();ink.arc(hit.x,hit.y,radius,0,Math.PI*2);ink.stroke();
      for(let i=0;i<160;i++){
        const a=i*2.39996, s=radius*(.4+.84*((i*37)%159)/159);
        ink.fillRect(hit.x+s*Math.cos(a),hit.y+s*Math.sin(a)+age*age*46,1+i%3,1.5);
      }
    }
    ink.restore();
  }
  function drawTrails(f,amp){
    ink.setTransform(2,0,0,2,0,0);
    ink.clearRect(0,0,704,384);
    const frame=Math.min(123,Math.floor(f*124));
    if(mode==="flow"&&!grains){
      ink.fillStyle=current%2?"#ffbb77":"#b6e7ff";
      for(let j=0;j<1200;j++){
        const a=j*2.4+f*.3, r=.3+((j*137)%103)/370;
        ink.globalAlpha=.22+.45*Math.sin(j+f*8)**2;
        ink.fillRect(352+620*r*Math.cos(a),192+358*r*Math.sin(a),1+amp,1+amp);
      }
      ink.globalAlpha=1;
    }
    if(mode==="original")return;
    const wisps=mode==="flow"&&!drag;
    if(wisps)ink.save();
    for(const [i,path] of data().paths.entries()){
      const x=path[frame*2],y=path[frame*2+1];
      if(x<0)continue;
      const color=["#ff8e58","#89fcff","#ffefac"][i%3];
      ink.strokeStyle=color;ink.fillStyle=color;
      ink.beginPath();
      for(let j=0;j<124;j++){
        if(path[j*2]<0)continue;
        ink.lineTo(path[j*2],path[j*2+1]);
      }
      if(!wisps){ink.setLineDash([3,4]);ink.lineWidth=1.1;ink.stroke();}
      if(wisps){
        ink.shadowColor=color;ink.shadowBlur=10;
        ink.globalAlpha=.52+amp*.39;
      }
      ink.setLineDash([]);
      ink.beginPath();
      for(let j=Math.max(0,frame-16);j<=frame;j++){
        if(path[j*2]>=0)ink.lineTo(path[j*2],path[j*2+1]);
      }
      ink.lineWidth=wisps?1.35:2.5;ink.stroke();
      ink.beginPath();ink.arc(x,y,wisps?2.6:4.2,0,Math.PI*2);ink.fill();
      ink.strokeStyle="#fff"; ink.lineWidth=wisps ? .8 : 1.5;ink.stroke();
      ink.strokeStyle=color;ink.lineWidth=1;
      ink.beginPath();ink.arc(x,y,(wisps?4:7)+amp*4,0,Math.PI*2);ink.stroke();
    }
    if(wisps)ink.restore();
  }
  function request(){
    if(!raf&&visible)raf=requestAnimationFrame(render);
  }
  function render(now){
    raf=0;
    if(!visible)return;
    const active=!hero.paused||drag||burst>0||pulses.length||Math.abs((pointer[0]<0?0:1)-force)>.01;
    if(active)request();
    if(now-lastPaint<30&&active&&!dirty&&!drag)return;
    lastPaint=now;
    if(stopAt!==null&&hero.currentTime>=stopAt){hero.pause();stopAt=null;}
    const f=clamp(hero.currentTime/lengthSeconds);
    if(current===3&&!hero.seeking&&!hero.paused){
      const beat=strikes.findIndex(at=>hero.currentTime>=at&&hero.currentTime<at+.15);
      if(beat!==-1&&beat!==previousBeat){
        pulse(.52,.69);
        if(!reduced)burst=.5;
      }
      previousBeat=beat;
    }
    const bars=data().wave;
    const amp=bars[Math.min(bars.length-1,Math.floor(f*bars.length))]/100;
    force+=(pointer[0]<0?-force:1-force)*.22;
    if(pointer[0]>=0)position=pointer;
    if(mode==="flow"&&grains){
      try{grains(hero.currentTime,amp,burst)}
      catch(error){
        if(error.name!=="SecurityError")throw error;
        grains=null;stage.classList.remove("ready");
      }
    }
    burst=burst<.015?0:burst*.8;
    drawTrails(f,amp);
    drawPulses(now);
    waveform(f);dirty=false;
  }
  function buttons(){
    start.querySelector("use").setAttribute("href",hero.paused?"#play":"#pause");
    start.setAttribute("aria-label",hero.paused?"Play scene":"Pause scene");
    speaker.querySelector("use").setAttribute("href",hero.muted?"#mute":"#sound");
    speaker.querySelector("span").textContent=hero.muted?"Sound off":"Sound on";
    speaker.setAttribute("aria-label",hero.muted?"Enable sound":"Mute");
    speaker.setAttribute("aria-pressed",!hero.muted);
    request();
  }
  function play(){hero.play().catch(buttons)}
  hero.onplay=()=>{if(!hero.muted)pauseOthers(hero);buttons()};
  hero.onpause=hero.onvolumechange=buttons;
  hero.onloadeddata=()=>{dirty=true;request()};
  // Coalesce pointer events during a decode. Never queue obsolete frames.
  function scrub(to){
    stopAt=null;
    if(hero.seeking)pendingSeek=to;
    else hero.currentTime=to;
    request();
  }
  hero.onseeked=()=>{
    dirty=true;
    if(pendingSeek!==null){hero.currentTime=pendingSeek;pendingSeek=null;}
    request();
  };
  start.onclick=()=>{stopAt=null;hero.paused?play():hero.pause()};
  speaker.onclick=()=>{
    hero.muted=!hero.muted;
    if(!hero.muted){pauseOthers(hero);play()}
  };
  slider.oninput=()=>scrub(slider.value/1000*(lengthSeconds-.001));
  const row=document.querySelector(".takes");
  takes.forEach(([id,title,note],i)=>{
    const button=document.createElement("button");
    button.innerHTML='<img alt=""><span>'+title+'</span>';
    button.querySelector("img").src=asset(id+".webp");
    button.setAttribute("aria-pressed",i===0);
    button.onclick=()=>{
      current=i;
      stopAt=pendingSeek=null;previousBeat=-1;pulses.length=0;
      [...row.children].forEach(el=>el.setAttribute("aria-pressed",el===button));
      $("coverNote").textContent=note;
      stage.toggleAttribute("data-vertical",i===2);
      stage.toggleAttribute("data-drum",i===3);
      hero.setAttribute("aria-label",title+", generated video and sound");
      setClip(hero,id);
      burst=reduced?0:1;
      play();layout();
    };
    row.append(button);
  });
  document.querySelectorAll(".switcher button").forEach(b=>b.onclick=()=>{
    mode=stage.dataset.view=b.dataset.view;
    pulses.length=0;
    for(const el of b.parentNode.children)el.setAttribute("aria-pressed",el===b);
    burst=reduced?0:.94;
    layout();
  });
  function strike(){
    const hit=strikes.find(at=>at>hero.currentTime+.12)??strikes[0];
    previousBeat=-1;
    pendingSeek=null;
    hero.muted=false;
    pauseOthers(hero);
    hero.currentTime=hit-.075;
    stopAt=hit+.38;
    play();
  }
  stage.onkeydown=e=>{
    if(e.key===" "||e.key==="Enter"){
      e.preventDefault();
      if(!e.repeat)current===3?strike():start.click();
    } else if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){
      e.preventDefault();
      const step=e.key==="ArrowLeft"||e.key==="ArrowDown"?-1:1;
      hero.pause();
      scrub(clamp(((pendingSeek??hero.currentTime)+step/24)/lengthSeconds)*(lengthSeconds-.001));
    }
  };
  function contact(e){
    const rect=stage.getBoundingClientRect();
    pointer=[clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height)];
    request();
  }
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    stage.setPointerCapture(e.pointerId);
    contact(e);
    if(current===3)return strike();
    pulse(...pointer);
    drag={x:pointer[0],y:pointer[1],t:hero.currentTime,play:!hero.paused};
    hero.pause();
  };
  stage.onpointermove=e=>{
    if(reduced&&!drag)return;
    contact(e);
    if(!drag)return;
    const delta=current===2?drag.y-pointer[1]:pointer[0]-drag.x;
    scrub(clamp(drag.t/lengthSeconds+delta*1.65)*(lengthSeconds-.001));
  };
  stage.onlostpointercapture=()=>{
    if(drag?.play&&visible)play();
    drag=null;pointer=[-2,-2];request();
  };
  stage.onpointerleave=()=>{if(!drag)pointer=[-2,-2]};
  new ResizeObserver(layout).observe(stage.parentNode);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible){
      if(!hero.paused)resume=hero.muted;
      hero.pause();
    }else{
      if(resume&&hero.muted&&!document.hidden){resume=false;play()}
      request();
    }
  }).observe(stage);
  layout();buttons();
})();
