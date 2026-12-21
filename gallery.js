"use strict";

const clips = [
  {
    "id": "billiards",
    "title": "Billiard collision",
    "group": "Impacts",
    "visual": "On a green billiard table under warm lamp light, a white cue ball rolls quickly to the right and strikes a red ball, which then rolls away to the right.",
    "sound": "A billiard ball rolling over felt, then a sharp, hard clack as it strikes another ball, followed by the struck ball rolling away."
  },
  {
    "id": "ambulance",
    "title": "Approaching siren",
    "group": "Object motion",
    "visual": "A white ambulance with flashing blue emergency lights drives straight toward the camera along an empty city avenue, growing until it is close to the camera.",
    "sound": "A wailing ambulance siren echoing between tall buildings. The sound is faint and distant at first and grows steadily louder as it comes closer, loudest at the end."
  },
  {
    "id": "lighthouse",
    "title": "Lighthouse push-in",
    "group": "Camera",
    "visual": "The camera pushes in steadily toward a white lighthouse standing on a grassy cliff above the sea.",
    "sound": "Waves breaking against a cliff and a steady sea wind."
  },
  {
    "id": "toast",
    "title": "Clinking glasses",
    "group": "Impacts",
    "visual": "Two hands holding crystal glasses of red wine draw apart and then clink the glasses together twice in a toast, with warm bokeh lights behind.",
    "sound": "Two clear, ringing clinks of crystal wine glasses."
  },
  {
    "id": "balloons",
    "title": "Three balloons",
    "group": "Object motion",
    "visual": "Three colourful hot air balloons drift in a clear blue sky above green rolling hills: the left one climbs far up to the right, the middle one sinks far down, and the right one climbs far up to the left.",
    "sound": "Distant hot air balloon burners and a light wind over open hills."
  },
  {
    "id": "cabin",
    "title": "Cabin pullback",
    "group": "Camera",
    "visual": "The camera pulls back steadily from a small wooden cabin with a lit window by a lake, revealing more of the autumn forest around it.",
    "sound": "Quiet autumn forest ambience by a lake."
  },
  {
    "id": "gong",
    "title": "Gong strikes",
    "group": "Impacts",
    "visual": "A hand swings a padded wooden mallet and strikes a large bronze gong hanging in a dark wooden frame twice.",
    "sound": "Two deep, resonant gong strikes, each ringing and slowly fading."
  },
  {
    "id": "icebreaker",
    "title": "Breaking ice",
    "group": "Object motion",
    "visual": "A red and blue icebreaker ship pushes forward through a field of white sea ice, travelling a long way toward the lower left.",
    "sound": "Thick ice cracking and scraping against a steel hull, with a low ship engine rumble."
  },
  {
    "id": "fountain",
    "title": "Overhead roll",
    "group": "Camera",
    "visual": "A top-down aerial view of a round stone fountain in a paved plaza; the camera rotates steadily clockwise around the centre of the fountain.",
    "sound": "Water splashing in a fountain in an open plaza."
  },
  {
    "id": "ramp",
    "title": "Wooden ramp",
    "group": "Impacts",
    "visual": "A wooden ball rolls down a small wooden ramp, picking up speed, and knocks into a stack of wooden blocks at the bottom, pushing them aside.",
    "sound": "A wooden ball rolling down a ramp, then a sharp wooden clack as it hits a stack of blocks that clatter."
  },
  {
    "id": "runner",
    "title": "Footsteps on leaves",
    "group": "Object motion",
    "visual": "A runner in a yellow shirt runs straight toward the camera along a forest path covered with dry autumn leaves, growing from a small figure in the distance until close to the camera.",
    "sound": "Running footsteps crunching on dry leaves and steady breathing. The sound is faint and distant at first and grows steadily louder as it comes closer, loudest at the end."
  },
  {
    "id": "sunflower",
    "title": "Dolly zoom",
    "group": "Camera",
    "visual": "A strong dolly zoom: the tall sunflower in the foreground stays the same size in the centre of the frame while the background behind it grows a lot and rushes closer. Rows of sunflowers stretch to a distant farmhouse and mountains in golden light.",
    "sound": "A light wind over a sunflower field with the faint buzzing of bees."
  },
  {
    "id": "hammer",
    "title": "Hammer strike",
    "group": "Bench",
    "visual": "A person wearing a blue denim shirt and a dark jacket stands at a workbench, holding a thin metal rod vertically against a light-colored wooden block with one hand while gripping a wooden-handled hammer in the other, striking the rod. A grey tool cabinet with red drawers sits in the background.",
    "sound": "Sharp, metallic clinking sounds from the hammer striking the metal rod, accompanied by the dull thud of the hammer head against the metal, set against a quiet workshop ambience."
  },
  {
    "id": "tomatoes",
    "title": "Falling tomatoes",
    "group": "Bench",
    "visual": "A hand wearing a black sleeve and a silver ring holds a cluster of small, round yellow cherry tomatoes with green stems over a grey surface. The tomatoes are glossy and vibrant. In the background, a whole lemon and a large yellow melon rest on the white table, with a few loose tomatoes scattered nearby. The hand releases the cluster, letting the tomatoes fall onto the surface.",
    "sound": "A series of soft, wet thuds as the cluster of cherry tomatoes hits the table surface. The sound is brief and distinct, with no other background ambience or noise."
  },
  {
    "id": "mortar",
    "title": "Grinding herbs",
    "group": "Bench",
    "visual": "A pair of hands grips a dark, rough-textured stone pestle inside a matching three-legged stone mortar. The mortar contains green leaves and other ingredients. One hand holds the rim of the mortar steady on a light-colored surface, while the other hand presses the pestle against the contents. A person in a floral top is visible in the background.",
    "sound": "A rhythmic grinding and scraping sound is produced by the stone pestle pressing against the bottom and sides of the stone mortar."
  }
];

const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const asset = filename => "media/" + filename;
function setClip(el, id) {
  el.poster = asset(id + ".webp");
  el.src = asset(id + ".mp4");
}

function choices(id, labels, choose) {
  const container = $(id);
  const buttons = labels.map((label, index) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.setAttribute("aria-pressed", index === 0);
    button.onclick = () => {
      for (const b of buttons) b.setAttribute("aria-pressed", b === button);
      choose(index);
    };
    container.append(button);
    return button;
  });
  choose(0);
}

// Each synchronized group has a single clock and one audible stream.
const groups = [];
const film = $("introVideo");
const chapters = [...document.querySelectorAll(".chapters button")];

function playFilm(time) {
  pauseOthers(film);
  film.currentTime = time;
  film.play().catch(() => film.focus({preventScroll:true}));
}
$("watchFilm").onclick = () => {
  $("film").scrollIntoView({block:"center", behavior: reduced ? "instant" : "smooth"});
  playFilm(0);
};
for (const chapter of chapters) {
  chapter.onclick = () => playFilm(Number(chapter.dataset.time));
}
film.addEventListener("timeupdate", () => {
  const current = chapters.filter(b => Number(b.dataset.time) <= film.currentTime).pop();
  for (const b of chapters) b.setAttribute("aria-current", b === current && !film.ended ? "true" : "false");
});
film.addEventListener("play", () => pauseOthers(film));

function pauseOthers(except) {
  if (except !== $("heroVideo")) $("heroVideo").pause();
  if (except !== film) film.pause();
  if (except !== video) video.pause();
  for (const group of groups) if (group !== except) group.pause();
}
video.addEventListener("play", () => pauseOthers(video));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseOthers();
    $("screenVideo").pause();
  }
});

function transport(id, videos, audible, draw = () => {}) {
  const bar = $(id);
  const master = videos[0];
  const button = document.createElement("button");
  const volume = document.createElement("button");
  const seek = document.createElement("input");
  const clock = document.createElement("output");
  const label = {compareBar:"comparison",transferBar:"motion transfer",sampleBar:"dataset sample"}[id];
  seek.type = "range";
  seek.min = 0;
  seek.max = 1000;
  seek.value = 0;
  seek.setAttribute("aria-label", "Seek " + label);
  bar.append(button, volume, seek, clock);
  let playing = false, muted = false, animation, generation = 0;
  function updateButtons() {
    button.innerHTML = icon(playing ? "pause" : "play");
    button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + label);
    volume.innerHTML = icon(muted ? "mute" : "sound");
    volume.setAttribute("aria-label", (muted ? "Unmute " : "Mute ") + label);
    videos.forEach((v,i) => { v.muted = muted || i !== audible; });
  }
  function paint() {
    const time = master.currentTime;
    seek.value = Math.round(time / lengthSeconds * 1000);
    clock.textContent = time.toFixed(2) + " / 5.17 s";
    draw(Math.min(123,Math.floor(time*24)));
  }
  function tick() {
    if (!playing) return;
    for (const v of videos.slice(1)) {
      if (!v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - master.currentTime) > .075) {
        v.currentTime = master.currentTime;
      }
    }
    paint();
    animation = requestAnimationFrame(tick);
  }
  function pause() {
    generation++;
    playing = false;
    cancelAnimationFrame(animation);
    for (const v of videos) v.pause();
    updateButtons();
  }
  async function start() {
    pauseOthers(group);
    const serial = ++generation;
    playing = true;
    updateButtons();
    try {
      await Promise.all(videos.map(v => v.play()));
      if (serial === generation) tick();
    } catch (error) {
      if (serial !== generation) return;
      pause();
      clock.textContent = "Retry";
    }
  }
  const group = {
    pause, start, paint,
    listen(i) {
      videos[audible].muted = true;
      audible = i;
      muted = false;
      updateButtons();
      if (!playing) start();
    }
  };
  groups.push(group);
  for (const v of videos) v.loop = true;
  master.addEventListener("loadedmetadata", paint);
  seek.oninput = () => {
    for (const v of videos) v.currentTime = lengthSeconds * seek.value / 1000;
    paint();
  };
  button.onclick = () => playing ? pause() : start();
  volume.onclick = () => { muted = !muted; updateButtons(); };
  updateButtons();
  paint();
  return group;
}

// Contacts are the onsets of the input trajectories. The stills show the frame at `still`.
const compareScenes = [
  {id:"golf", title:"Golf swing", still:72, contacts:[3, 3.12], heard:[
    "One sharp strike at the contact", "Clicks throughout the clip", "No swing and no impact", "No swing and no impact"]},
  {id:"goalie", title:"Hockey save", still:28, contacts:[1, 1.17, 1.38, 1.62], heard:[
    "One thud as the glove catches", "Silent at the catch", "Extra sounds around the catch", "Glove stays low, constant noise"]}
];
const competitors = [["","DragAV"],["-avcontrol","AVControl"],["-h3","H3"],["-ltx2","LTX-2"]];
let compareScene = compareScenes[0], compareStarted = false;
const modelButtons = competitors.map(([, name], i) => {
  const button = document.createElement("button");
  button.innerHTML = '<span class="shot"><video playsinline preload="none"></video><canvas width="704" height="384" aria-hidden="true"></canvas></span>'
    + '<span class="mel"><img alt=""><i class="playhead"></i></span><span class="name">' + icon("sound") + name + '</span><span class="heard"></span>';
  button.setAttribute("aria-pressed", i === 0);
  button.onclick = () => {
    modelButtons.forEach(b => b.setAttribute("aria-pressed", b === button));
    compare.listen(i);
  };
  $("models").append(button);
  return button;
});
const comparison = modelButtons.map(b => b.querySelector("video"));
function drawComparison() {
  const time = comparison[0].currentTime;
  const frame = compareStarted ? Math.min(123, Math.floor(time * 24)) : compareScene.still;
  modelButtons.forEach((button, i) => {
    drawControlPaths(button.querySelector("canvas"), frame, i > 1);
    const head = button.querySelector(".playhead");
    head.hidden = !compareStarted;
    head.style.left = time / lengthSeconds * 100 + "%";
  });
}

// The posters are the first frames at or after 1.65 s (frame 40 at 24 fps).
const posterFrame = 40;
const pathSwitches = [$("compareToggle"), $("galleryToggle"), $("clipToggle")];
let pathsOn = true;
function drawControlPaths(canvas, frame, dotsOnly = false) {
  const ctx = canvas.getContext("2d");
  const paths = galleryPaths[canvas.dataset.clip];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!paths || !pathsOn) return;
  const width = Math.max(canvas.clientWidth, canvas.clientHeight * 11/6);
  const scale = Math.max(1, Math.min(2.45, 640 / width));
  const ratio = canvas.width / 704;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.lineCap = ctx.lineJoin = "round";
  const colors = ["#ff9653", "#72faff", "#ffe985"];
  paths.forEach((path, i) => {
    const color = colors[i % colors.length];
    const k = frame * 2;
    // A dashed guide shows the input path, the solid segment follows playback.
    for (const guide of dotsOnly ? [] : [true, false]) {
      ctx.beginPath();
      let pen = false;
      const first = guide ? 0 : Math.max(0, k-48);
      const last = guide ? path.length-2 : k;
      for (let j=first; j<=last; j+=2) {
        if (path[j]<0) { pen=false; continue; }
        if (pen) ctx.lineTo(path[j],path[j+1]);
        else ctx.moveTo(path[j],path[j+1]);
        pen=true;
      }
      ctx.setLineDash(guide ? [4*scale,3.5*scale] : []);
      ctx.strokeStyle = "#0009";
      ctx.lineWidth = (guide ? 3.5 : 5) * scale;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = (guide ? 1.8 : 3) * scale;
      ctx.stroke();
    }
    if (path[k]<0) return;
    ctx.beginPath();
    ctx.arc(path[k],path[k+1],5*scale,0,Math.PI*2);
    ctx.strokeStyle="#111a";
    ctx.lineWidth=4*scale;
    ctx.stroke();
    ctx.fillStyle=color;
    ctx.fill();
    ctx.lineWidth=1.6*scale;
    ctx.strokeStyle="white";
    ctx.stroke();
  });
}

function followClip(player, getOverlay) {
  let animation;
  function tick() {
    const overlay=getOverlay();
    if(!overlay)return;
    drawControlPaths(overlay, Math.min(123,Math.floor(player.currentTime*24)));
    if (!player.paused && pathsOn && overlay.dataset.clip) animation=requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(animation);
    tick();
  }
  for (const type of ["play","pause","seeked","loadedmetadata"]) player.addEventListener(type,refresh);
  return refresh;
}
const refreshDialog = followClip($("screenVideo"), ()=>$("clipPaths"));
function refreshPaths() {
  for (const canvas of $("clips").querySelectorAll("canvas")) {
    drawControlPaths(canvas,posterFrame);
  }
  refreshPreview();
  refreshDialog();
  drawComparison();
}
for (const button of pathSwitches) {
  button.onclick = () => {
    pathsOn = !pathsOn;
    for (const toggle of pathSwitches) {
      toggle.setAttribute("aria-pressed", pathsOn);
      toggle.textContent=pathsOn ? "Hide trajectories" : "Show trajectories";
    }
    refreshPaths();
  };
}
const compare = transport("compareBar", comparison, 0, drawComparison);
for (const type of ["play", "seeking"]) comparison[0].addEventListener(type, () => { compareStarted = true; });
choices("compareScenes", compareScenes.map(s => s.title), index => {
  compare.pause();
  compareScene = compareScenes[index];
  compareStarted = false;
  modelButtons.forEach((button, i) => {
    const id = compareScene.id + competitors[i][0];
    comparison[i].poster = asset(id + "-contact.webp");
    comparison[i].src = asset(id + ".mp4");
    button.querySelector("canvas").dataset.clip = compareScene.id;
    button.querySelector(".mel img").src = asset(id + "-mel.webp");
    button.querySelector(".heard").textContent = compareScene.heard[i];
    button.querySelectorAll(".contact").forEach(line => line.remove());
    for (const at of compareScene.contacts) {
      const line = document.createElement("i");
      line.className = "contact";
      line.style.left = at / lengthSeconds * 100 + "%";
      button.querySelector(".mel").append(line);
    }
  });
  compare.paint();
});
new ResizeObserver(refreshPaths).observe($("clips"));

// Only the hovered tile needs a decoder. Touch devices open the full player.
const preview = document.createElement("video");
preview.muted = preview.loop = preview.playsInline = true;
preview.setAttribute("aria-hidden", "true");
const refreshPreview=followClip(preview, ()=>preview.parentElement?.querySelector("canvas"));
function stopPreview() {
  const canvas = preview.parentElement?.querySelector("canvas");
  preview.pause();
  preview.remove();
  if(canvas) drawControlPaths(canvas, posterFrame);
}
function showTiles(id, list) {
  stopPreview();
  $(id).replaceChildren(...list.map(item => {
    const el = document.createElement("button");
    el.innerHTML = '<img loading="lazy" alt=""><span class="tileTitle"></span><span class="open">'+icon("play")+'</span>';
    el.querySelector("img").src = asset(item.id + ".webp");
    el.querySelector(".tileTitle").textContent = item.title;
    const hasPaths=!!galleryPaths[item.id];

    if (hasPaths) {
      const canvas=document.createElement("canvas");
      canvas.width=704;
      canvas.height=384;
      canvas.dataset.clip=item.id;
      canvas.setAttribute("aria-hidden","true");
      el.append(canvas);
    }
    if (!reduced && matchMedia("(hover:hover)").matches) {
      el.onpointerenter = () => {
        preview.src = asset(item.id + ".mp4");
        el.append(preview);
        preview.play().catch(error=>{if(error.name!=="AbortError")stopPreview()});
      };
      el.onpointerleave = stopPreview;
    }
    el.onclick = () => {
      stopPreview();
      pauseOthers();
      $("clipToggle").hidden=!hasPaths;
      $("clipPaths").dataset.clip=hasPaths ? item.id : "";
      drawControlPaths($("clipPaths"),posterFrame);
      $("clipTitle").textContent = item.title;
      $("visual").textContent = item.visual;
      $("soundPrompt").textContent = item.sound;
      setClip($("screenVideo"),item.id);
      $("screen").showModal();
      $("screenVideo").play().catch(()=>{});
    };
    return el;
  }));
  if(id==="clips") refreshPaths();
}
const filters = ["All","Impacts","Object motion","Camera"];
choices("filters",filters,i=>showTiles("clips",clips.filter(c=>c.group!=="Bench" && (!i || c.group===filters[i]))));
showTiles("benchClips",clips.filter(c=>c.group==="Bench"));
$("closeScreen").onclick=()=>$("screen").close();
$("screen").onclick=e=>{ if(e.target===$("screen")) $("screen").close(); };
$("screen").onclose=()=>$("screenVideo").pause();

const pairs = [
  ["fox","Dog to fox","Compare the rhythm of the paws as the fox follows the dog’s path. Listen for light footfalls against the road."],
  ["yacht","Icebreaker to yacht","The camera circles both vessels. The yacht moves through open water with a low engine hum and waves against its hull."],
  ["robot","Boxer to robot","Watch how the robot follows the boxer’s strikes. Listen for the mechanical sounds that accompany the movement."]
];
const transfer = transport("transferBar",[$("transferClip"),$("sourceClip")],0);
choices("transfers",pairs.map(p=>p[1]),i=>{
  transfer.pause();
  const [id,title,note] = pairs[i];
  setClip($("transferClip"),id);
  setClip($("sourceClip"),id+"-source");
  $("editedFrame").src=asset(id+"-input.webp");
  $("editedFrame").alt=title+" target image";
  $("transferNote").textContent=note;
  transfer.paint();
});

const samples = [
  ["cycling","Cycling","A cyclist rides along a winding mountain road. Watch the road markings move past the rider as the tires hum."],
  ["forge","Forging","A hammer strikes heated metal on an anvil. Follow the hammer head and listen for each metallic clang."],
  ["motorboat","Motorboat","A red motorboat leaves a widening wake on a calm river. The engine runs continuously as the boat crosses the frame."]
];
let sampleID=samples[0][0];
const ctx=$("dots").getContext("2d");
function drawSample(frame) {
  ctx.clearRect(0,0,704,384);
  if ($("dots").hidden) return;
  const tracks=sampleTracks[sampleID];
  for(let i=0;i<128;i+=2) {
    if (tracks[frame][i]<0) continue;
    ctx.fillStyle=ctx.strokeStyle="hsl("+(i*67%360)+" 100% 65%)";
    ctx.lineWidth=2;
    ctx.beginPath();
    for(let t=frame;t>=Math.max(0,frame-9);t--) {
      if(tracks[t][i]<0) break;
      ctx.lineTo(tracks[t][i],tracks[t][i+1]);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tracks[frame][i],tracks[frame][i+1],3,0,2*Math.PI);
    ctx.fill();
    ctx.strokeStyle="#15233a";
    ctx.lineWidth=.9;
    ctx.stroke();
  }
}
const sampler=transport("sampleBar",[$("sample")],0,drawSample);
choices("samples",samples.map(s=>s[1]),i=>{
  sampler.pause();
  sampleID=samples[i][0];
  setClip($("sample"),sampleID);
  $("sampleText").textContent=samples[i][2];
  sampler.paint();
});
$("showTracks").onclick=()=>{
  $("dots").hidden=!$("dots").hidden;
  $("showTracks").setAttribute("aria-pressed",!$("dots").hidden);
  $("showTracks").textContent=$("dots").hidden?"Show tracks":"Hide tracks";
  sampler.paint();
};
