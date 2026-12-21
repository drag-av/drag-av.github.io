"use strict";

const scenes = [
  ["snd_basketball", "Basketball", "Listen for the shorter gaps between bounces as the ball loses height."],
  ["golf", "Golf swing", "Follow the arc of the club and listen for the moment of contact."],
  ["ap_heli", "Approach", "Follow the helicopter as it gets closer and the rotor noise grows louder."],
  ["snd_drum", "Snare drum", "Compare the downward strokes of the drumstick with the sharp peaks in the waveform."],
  ["multi_balloons_xl", "Two balloons", "Follow the two balloons as they move in different directions over the lake."],
  ["rl_handstand_monk", "Motion transfer", "A handstand transfers to a new setting. Follow the paths of the feet."],
  ["pan_beach_xl", "Beach pan", "The camera pans left along the shore while the waves continue to break."],
  ["dolly_tulip_l", "Dolly zoom", "The flower stays centered while the background changes scale."],
  ["roll_ship_l", "Camera roll", "The camera rotates above an icebreaker moving through the ice."],
  ["zoom_palace_xl", "Palace zoom", "The camera moves in toward the fountain under the central arch."],
  ["obj_heli_fly", "Takeoff", "A helicopter lifts off the runway and moves away to the left."],
];
const $ = id => document.getElementById(id);
const video = $("result"), points = $("points").getContext("2d"), wave = $("wave").getContext("2d");
const playedColor = getComputedStyle(wave.canvas).getPropertyValue("--accent").trim();
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lengthSeconds = 124 / 24;
let index = 0;
let loop = 0;
const svg = (id, name, attrs) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  $(id).append(node);
};

const ball = motion.snd_basketball;
const y = ball.paths[0].filter((_, i) => i % 2);
const lo = Math.min(...y), span = Math.max(...y) - lo;
svg("height", "polyline", {points: y.map((v,i) => [i*800/y.length, 8+82*(v-lo)/span].join(",")).join(" "),
  fill:"none", stroke:"currentColor", "stroke-width":2.6,"vector-effect":"non-scaling-stroke"});
ball.wave.forEach((v,i) => {
  const x = (i+.5)*800/ball.wave.length;
  svg("audio", "line", {x1:x,x2:x,y1:42-v*.4,y2:42+v*.4,stroke:"currentColor","stroke-width":2.3});
});

function drawPaths(paths, frame) {
  points.setTransform(2,0,0,2,0,0);
  points.clearRect(0,0,704,384);
  points.lineCap = "round";
  points.lineJoin = "round";
  points.shadowColor = "rgba(0,0,0,.42)";
  points.shadowBlur = 4;
  for (const [i,track] of paths.entries()) {
    const color = ["#ff8745","#ffe495","#92c8ff"][i%3];
    const visible = track[frame*2] >= 0;
    const radius = paths.length === 1 ? 9 : 5;
    points.strokeStyle = color;
    points.lineWidth = paths.length === 1 ? 3.6 : 2.5;
    points.beginPath();
    let pen = false;
    for (let t=0; t<track.length; t+=2) {
      if (track[t]<0) {pen=false;continue;}
      if (pen) points.lineTo(track[t],track[t+1]);
      else points.moveTo(track[t],track[t+1]);
      pen=true;
    }
    points.globalAlpha=.78;
    points.stroke();
    points.globalAlpha=1;
    for (const t of visible ? [0, frame*2] : [0]) {
      points.beginPath();
      points.arc(track[t],track[t+1],t ? radius : radius*.82,0,2*Math.PI);
      points.fillStyle=t ? color : "#172137";
      points.fill();
      points.strokeStyle="#fff";
      points.lineWidth=2;
      points.stroke();
    }
  }
}

function render() {
  const {paths,wave:bars}=motion[scenes[index][0]];
  const fraction = Math.min(1,video.currentTime / lengthSeconds);
  drawPaths(paths,Math.min(123,Math.floor(fraction*124)));
  const w=wave.canvas.width,h=wave.canvas.height;
  wave.clearRect(0,0,w,h);
  const n=Math.min(bars.length,Math.floor(w/7));
  for(let j=0;j<n;j++) {
    const from=Math.floor(j*bars.length/n), to=Math.floor((j+1)*bars.length/n);
    const size=Math.max(4,Math.max(...bars.slice(from,to))*h*.009);
    wave.fillStyle=j/n<fraction ? playedColor : "#736e69";
    wave.fillRect(j*w/n,(h-size)/2,Math.max(2,w/n*.6),size);
  }
  wave.fillStyle=playedColor;
  wave.fillRect(fraction*w-2,2,4,h-4);
  $("seek").value=Math.round(fraction*1000);
  $("seek").setAttribute("aria-valuetext",video.currentTime.toFixed(2)+" seconds");
  $("time").textContent=video.currentTime.toFixed(2)+" / 5.17 s";
}

function tick(){
  render();
  if (!video.paused) loop=requestAnimationFrame(tick);
}
function sync(){
  const audible=!video.muted&&!video.paused;
  $("listen").classList.toggle("active",audible);
  $("listen").querySelector("span").textContent=audible?"Mute sound":"Play with sound";
  $("listen").querySelector("use").setAttribute("href",audible?"#mute":"#sound");
  $("toggle").querySelector("use").setAttribute("href",video.paused?"#play":"#pause");
  $("toggle").setAttribute("aria-label",video.paused?"Play":"Pause");
  $("volume").querySelector("use").setAttribute("href",video.muted?"#mute":"#sound");
  $("volume").setAttribute("aria-label",video.muted?"Enable sound":"Mute");
  cancelAnimationFrame(loop);
  tick();
}
function play(){
  video.play().catch(sync);
}
function selectScene(i){
  index=(i+scenes.length)%scenes.length;
  const [id,title,description]=scenes[index], path="media/"+id;
  $("frame").src=video.poster=path+".webp";
  $("frame").alt=title+" with input trajectories";
  $("scene").textContent=title;
  $("description").textContent=description;
  $("count").textContent=String(index+1).padStart(2,"0")+" / "+scenes.length;
  video.src=path+".mp4";
  video.setAttribute("aria-label",title+". "+description);
  const strip=$("strip");
  [...strip.children].forEach((btn,j)=>btn.setAttribute("aria-pressed",index===j));
  const active=strip.children[index];
  strip.scrollTo({left:active.offsetLeft-(strip.clientWidth-active.clientWidth)/2,behavior:reduced?"instant":"smooth"});
  render();
  play();
}
scenes.forEach(([id,title],i)=>{
  const btn=document.createElement("button");
  btn.innerHTML='<img src="media/'+id+'.webp" alt=""><span>'+title+'</span>';
  btn.setAttribute("aria-pressed",i===0);
  btn.onclick=()=>selectScene(i);
  $("strip").append(btn);
});
new ResizeObserver(()=>{
  wave.canvas.width=wave.canvas.clientWidth*2;
  wave.canvas.height=wave.canvas.clientHeight*2;
  render();
}).observe(wave.canvas.parentNode);
$("prev").onclick=()=>selectScene(index-1);
$("nextScene").onclick=()=>selectScene(index+1);
$("listen").onclick=()=>{
  if(!video.muted&&!video.paused){video.muted=true;return;}
  video.muted=false;
  video.currentTime=0;
  play();
  if (video.getBoundingClientRect().top<0 || video.getBoundingClientRect().bottom>innerHeight) $("examples").scrollIntoView();
};
$("volume").onclick=()=>{video.muted=!video.muted;if(!video.muted)play();};
video.onclick=$("toggle").onclick=()=>video.paused?play():video.pause();
$("seek").oninput=e=>{video.currentTime=e.target.value/1000*lengthSeconds;render();};
$("full").onclick=()=>{
  if(video.requestFullscreen) video.requestFullscreen();
  else if(video.webkitEnterFullscreen) video.webkitEnterFullscreen();
};
video.onfullscreenchange=()=>{video.controls=!!document.fullscreenElement;};
for(const event of ["play","pause","loadedmetadata","volumechange","seeked"])video.addEventListener(event,sync);
document.addEventListener("visibilitychange",()=>{if(document.hidden)video.pause();});
for(const button of document.querySelectorAll("[data-copy]")) button.onclick=async()=>{
  const label=button.querySelector("span"), source=$(button.dataset.copy);
  try{await navigator.clipboard.writeText(source.textContent);label.textContent="Copied";}
  catch{window.getSelection().selectAllChildren(source);label.textContent="Selected";}
  setTimeout(()=>label.textContent="Copy",1900);
};
sync();
// Keep the large player idle until it enters the viewport.
let resumeExample = !reduced;
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) {
    if (!video.paused) {resumeExample = video.muted; video.pause();}
  } else if (resumeExample && video.muted && !document.hidden && $("introVideo").paused && !document.querySelector("dialog[open]") && [...document.querySelectorAll("video")].every(v=>v.paused||v.muted)) {
    resumeExample = false;
    play();
  }
}).observe(video);
