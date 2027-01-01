const el = id => document.getElementById(id);
const slot = /\{([^{}\n]+)\}/gu;
const storageKey = "parody-press.templates.v1";
function readCollection() {
  const entries = JSON.parse(localStorage.getItem(storageKey) || "[]");
  return entries.filter(item => item && typeof item.name === "string" && typeof item.pattern === "string");
}
let collection = [];
try { collection = readCollection(); } catch { el("status").textContent = "无法读取本地收藏。"; }
const templates = builtins.concat(collection);
let current, inputs, output, currentPattern;
function patternFor(template) {
  return el("language").value === "en" && template.english ? template.english : template.pattern;
}
function refresh(index, edits = []) {
  current = templates[index];
  currentPattern = patternFor(current);
  const words = [...new Set(Array.from(currentPattern.matchAll(slot), m => m[1]))];
  inputs = new Map();
  el("fields").replaceChildren(...words.map((word,i) => {
    const label = document.createElement("label");
    label.textContent = current.labels?.[i] || `替换「${word}」`;
    const input = document.createElement("input");
    input.required = true;
    input.maxLength = Math.max(80,word.length);
    input.value = edits[i] ?? word;
    inputs.set(word,input);
    label.append(input);
    return label;
  }));
  render();
}
function render() {
  output = currentPattern.replace(slot,(_,key) => inputs.get(key).value.trim());
  drawPoster(el("poster"), output);
  el("poster").setAttribute("role","img");
  el("poster").setAttribute("aria-label",output);
}
function drawPoster(canvas, text) {
  const ctx = canvas.getContext("2d");
  const font = 'bold 44px Georgia, "Songti SC", serif';
  ctx.font = font;
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const token of paragraph.match(/[a-zA-Z0-9'-]+|\s+|./gu) || []) {
      if (line && ctx.measureText(line + token).width > 772) {
        lines.push(line.trimEnd());
        line = "";
      }
      for (const char of token) {
        if (ctx.measureText(line + char).width > 772) {
          lines.push(line);
          line = "";
        }
        if (line || char.trim()) line += char;
      }
    }
    lines.push(line);
  }
  canvas.height = Math.max(530, 250 + lines.length*68);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0,0,900,canvas.height);
  ctx.fillStyle = "#ae3929";
  ctx.font = "bold 20px monospace";
  ctx.fillText("串 子 语 录　 /　 PARODY PRESS",64,64);
  ctx.fillRect(64,88,772,2);
  ctx.font = font;
  ctx.fillStyle = "#292721";
  lines.forEach((line,i) => ctx.fillText(line,64,174+i*68));
  ctx.fillRect(64,canvas.height-84,772,1);
}
const cards = templates.map((template, index) => {
  const card = document.createElement("label");
  card.className = "template-card";
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "template";
  radio.defaultChecked = index === 0;
  radio.onchange = () => {
    refresh(index);
    el("status").textContent = "";
  };
  const preview = document.createElement("canvas");
  preview.width = 900;
  preview.setAttribute("aria-hidden", "true");
  card.append(radio, preview);
  el("library").append(card);
  return {template, radio, preview};
});
function updateSamples() {
  for (const {template, radio, preview} of cards) {
    const sample = patternFor(template).replace(slot, "$1");
    radio.setAttribute("aria-label", `${template.name}：${sample}`);
    drawPoster(preview, sample);
  }
}
el("language").onchange = () => {
  const edits = Array.from(inputs, ([word, input]) => input.value === word ? undefined : input.value);
  updateSamples();
  refresh(templates.indexOf(current), edits);
  el("status").textContent = "";
};
function generate() {
  if (!el("editor").reportValidity()) return false;
  render();
  return true;
}
el("editor").onsubmit = event => {
  event.preventDefault();
  if (generate()) el("status").textContent = "成稿已更新。";
};
el("save").onclick = () => {
  if (!generate()) return;
  const link = document.createElement("a");
  link.download = `${current.name}.png`;
  link.href = el("poster").toDataURL("image/png");
  link.click();
};
el("copy").onclick = async () => {
  if (!generate()) return;
  try {
    await navigator.clipboard.writeText(output);
    el("status").textContent = "已复制文字。";
  } catch {
    const text = document.createElement("textarea");
    text.readOnly = true;
    text.value = output;
    el("status").replaceChildren("请手动复制：",text);
    text.select();
  }
};
el("collect").onclick = () => {
  let repo = document.querySelector('meta[name="github-repository"]').content.trim();
  const pages = location.hostname.match(/^([\w-]+)\.github\.io$/i);
  if (!repo && pages) {
    const project = location.pathname.split("/")[1];
    repo = `${pages[1]}/${project && project !== "index.html" ? project : location.hostname}`;
  }
  if (repo) {
    location.assign(`https://github.com/${repo}/issues/new?template=quote.yml`);
  } else {
    el("dialog").showModal();
  }
};
updateSamples();
refresh(0);
