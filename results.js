"use strict";
(() => {
  // The table holds the numbers. The chart below only redraws one of its columns.
  const metrics = [
    {name:"EPE", title:"End-point error", unit:"px", group:"Video-motion", refs:[["Static video", 74.38]],
     note:"DragAV cuts the error of the next best method, Wan-Move, by more than half. MOVA, LTX-2 and H3 see only text and a first frame. They score worse than a video that never moves."},
    {name:"AMC", title:"Audio-motion contact score", group:"Audio-motion", higher:true, refs:[["Reference audio", 0.454]],
     note:"DragAV scores 2.4 times the best baseline. AVControl also receives the trajectories, but they steer only its video."},
    {name:"ETE", title:"Event timing error", unit:"ms", group:"Audio-motion", refs:[["Reference audio", 97.1], ["Audio from another clip", 207.5]],
     note:"DragAV comes within 4 ms of the reference audio. AVControl is about as far off as audio borrowed from another clip."},
    {name:"FVD", title:"Fréchet video distance", group:"Video quality",
     note:"DragAV is closest to the reference videos. H3, its base model, is second."},
    {name:"PSNR", title:"Peak signal-to-noise ratio", unit:"dB", group:"Video quality", higher:true,
     note:"Matching the reference motion also brings each frame closer to the reference frame."},
    {name:"SSIM", title:"Structural similarity", group:"Video quality", higher:true,
     note:"DragAV and Wan-Move are nearly tied. Both follow the input trajectories closely."},
    {name:"FAD", title:"Fréchet audio distance", group:"Audio quality",
     note:"H3, the base model without trajectory control, scores best. DragAV is second, almost level with MOVA."},
    {name:"CU", title:"Content usefulness", group:"Audio quality", higher:true,
     note:"Audiobox Aesthetics rates the audio of DragAV highest, followed by LTX-2."},
    {name:"PQ", title:"Production quality", group:"Audio quality", higher:true,
     note:"Audiobox Aesthetics rates the audio of DragAV highest, followed by LTX-2."}
  ];
  const rows = [...$("scores").tBodies[0].rows].map(row => {
    const head = row.cells[0];
    return {
      name: head.firstChild.textContent,
      type: head.querySelector("small").textContent,
      ours: row.classList.contains("ours"),
      values: [...row.cells].slice(1).map(cell => cell.textContent)
    };
  });
  const make = (tag, className, text = "") => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };

  function bar(share, ours) {
    const track = make("span", "track");
    const fill = make("i", ours ? "ours" : "");
    fill.style.width = share * 100 + "%";
    track.append(fill);
    return track;
  }

  const buttons = [];
  function show(index) {
    const metric = metrics[index];
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === index));
    for (const cell of $("scores").querySelectorAll("tr > *")) {
      cell.classList.toggle("picked", cell.parentNode.cells.length === metrics.length + 1 && cell.cellIndex === index + 1);
    }
    $("metricName").textContent = metric.title + (metric.unit ? ", " + metric.unit : "");
    $("metricDirection").textContent = metric.higher ? "Higher is better" : "Lower is better";
    $("metricNote").textContent = metric.note;

    const scored = rows.map(row => ({...row, text:row.values[index], value:Number(row.values[index])}));
    const audible = scored.filter(row => !Number.isNaN(row.value)).sort((a, b) => metric.higher ? b.value - a.value : a.value - b.value);
    const refs = metric.refs || [];
    const top = Math.max(...audible.map(row => row.value), ...refs.map(ref => ref[1]));
    const list = audible.map(row => {
      const line = make("div", "bar" + (row.ours ? " ours" : ""));
      const label = make("span", "who", row.name);
      label.append(make("small", "", row.type));
      const track = bar(row.value / top, row.ours);
      for (const [, at] of refs) {
        const mark = make("i", "ref");
        mark.style.left = at / top * 100 + "%";
        track.append(mark);
      }
      line.append(label, track, make("span", "value", row.text));
      return line;
    });
    if (refs.length) {
      const line = make("div", "bar refs");
      const track = make("span", "track");
      for (const [name, at] of refs) {
        const share = at / top;
        const label = make("span", "", name + " " + at);
        label.style.left = share * 100 + "%";
        label.style.translate = share > .85 ? "-100%" : "-50%";
        track.append(label);
      }
      line.append(make("span", "who"), track);
      list.push(line);
    }
    const silent = scored.filter(row => Number.isNaN(row.value)).map(row => row.name);
    if (silent.length) list.push(make("p", "silent", silent.join(" and ") + " generate no audio."));
    $("bars").replaceChildren(...list);
  }

  let group;
  metrics.forEach((metric, i) => {
    if (!group || group.dataset.name !== metric.group) {
      group = make("div", "metricgroup");
      group.dataset.name = metric.group;
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", metric.group);
      group.append(make("small", "", metric.group));
      $("metrics").append(group);
    }
    const button = make("button", "", metric.name);
    button.title = metric.title;
    button.onclick = () => show(i);
    buttons.push(button);
    group.append(button);
  });
  show(0);

  // Ablation pairs: metric | unit | direction | without | with
  for (const box of document.querySelectorAll("[data-effects]")) {
    const [before, after] = (box.dataset.labels || "Without|With").split("|");
    for (const effect of box.dataset.effects.split(";")) {
      const [name, unit, direction, without, full] = effect.split("|");
      const pair = make("div", "effect");
      pair.append(make("strong", "", name + (unit ? ", " + unit : "") + (direction === "lower" ? " ↓" : " ↑")));
      const top = Math.max(without, full);
      for (const [label, text, ours] of [[before, without, false], [after, full, true]]) {
        const line = make("div", "bar" + (ours ? " ours" : ""));
        line.append(make("span", "who", label), bar(text / top, ours), make("span", "value", text));
        pair.append(line);
      }
      box.append(pair);
    }
  }
})();
