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
let revision = 0;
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
  el("target").value = sourceLanguage();
  showOriginal();
}
function sourceLanguage() {
  return currentPattern === current.english ? "en" : "zh";
}
function compose() {
  return currentPattern.replace(slot,(_,key) => inputs.get(key).value.trim());
}
function display(text) {
  output = text;
  drawPoster(el("poster"), output);
  el("poster").setAttribute("role","img");
  el("poster").setAttribute("aria-label",output);
}
function showOriginal() {
  revision++;
  display(compose());
  el("save").disabled = el("copy").disabled = false;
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
function chooseCard(index) {
  cards[index].radio.click();
  cards[index].radio.focus({preventScroll:true});
  cards[index].radio.closest("label").scrollIntoView({block:"nearest"});
}
el("roll").onclick = () => {
  const count = cards.length;
  const index = count > 1
    ? (templates.indexOf(current) + 1 + Math.floor(Math.random() * (count - 1))) % count
    : 0;
  chooseCard(index);
};
const searchIndex = templates.map(template => ({
  name:template.name.toLowerCase(),
  text:[template.pattern, template.english, ...(template.labels || [])].join(" ").replace(slot,"$1").toLowerCase()
}));
const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", {granularity:"word"}) : null;
function searchTemplates() {
  const query = el("query").value.trim().toLowerCase();
  const parts = segmenter
    ? Array.from(segmenter.segment(query)).filter(part => part.isWordLike).map(part => part.segment)
    : query.split(/\s+/);
  const terms = [...new Set([query, ...parts].filter(Boolean))];
  const ranked = searchIndex.map(({name,text}, index) => {
    const score = terms.reduce((sum, term) => sum +
      (name.includes(term) ? 3 : 0) + (text.includes(term) ? 1 : 0), 0);
    return {index,score};
  }).filter(item => !query || item.score).sort((a,b) => b.score - a.score);
  const matches = el("matches");
  matches.replaceChildren(...ranked.map(({index}) => {
    const template = templates[index];
    const button = document.createElement("button");
    button.textContent = patternFor(template).replace(slot,"$1");
    button.onclick = () => {
      el("search-dialog").close();
      chooseCard(index);
    };
    return button;
  }));
  if (!ranked.length) matches.textContent = "没有找到模板，换个关键词试试。";
}
el("search-open").onclick = () => {
  el("query").value = "";
  searchTemplates();
  el("search-dialog").showModal();
  el("query").focus();
};
el("query").oninput = searchTemplates;
el("query").onkeydown = event => {
  if (event.key === "Enter" && !event.isComposing) el("matches").querySelector("button")?.click();
};
el("language").onchange = () => {
  const edits = Array.from(inputs, ([word, input]) => input.value === word ? undefined : input.value);
  updateSamples();
  refresh(templates.indexOf(current), edits);
  el("status").textContent = "";
};
async function translate(text, from, to) {
  const endpoint = document.querySelector('meta[name="translation-endpoint"]').content;
  if (endpoint) {
    const response = await fetch(endpoint, {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({text, from, to}), signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) throw new Error("翻译服务暂不可用，请重试。");
    const result = await response.json();
    if (!result.text?.trim()) throw new Error("翻译服务未返回译文。");
    return result.text;
  }
  const options = {sourceLanguage:from === "zh" ? "zh-Hans" : from, targetLanguage:to === "zh" ? "zh-Hans" : to};
  if (!window.Translator || await Translator.availability(options) === "unavailable") {
    throw new Error("当前浏览器不支持此语言对，本站尚未启用云翻译。");
  }
  const translator = await Translator.create(options);
  try { return await translator.translate(text); }
  finally { translator.destroy(); }
}
async function generate() {
  const request = ++revision;
  if (!el("editor").reportValidity()) {
    el("target").value = sourceLanguage();
    showOriginal();
    return;
  }
  const text = compose(), from = sourceLanguage(), to = el("target").value;
  el("save").disabled = el("copy").disabled = true;
  try {
    let result = text;
    if (from !== to) {
      el("status").textContent = "正在翻译整句…";
      result = await translate(text, from, to);
    }
    if (request !== revision) return;
    display(result);
    el("status").textContent = "成稿已更新。";
  } catch (error) {
    if (request !== revision) return;
    el("target").value = from;
    display(text);
    el("status").textContent = `已保留原文。${error.message}`;
  } finally {
    if (request === revision) el("save").disabled = el("copy").disabled = false;
  }
}
el("target").onchange = generate;
el("editor").oninput = () => {
  if (el("target").value === sourceLanguage()) {
    showOriginal();
    el("status").textContent = "";
  } else {
    revision++;
    el("save").disabled = el("copy").disabled = true;
    el("status").textContent = "关键词已修改，点击「一键改写并翻译」更新译文。";
  }
};
el("editor").onsubmit = event => {
  event.preventDefault();
  generate();
};
el("save").onclick = () => {
  if (!el("editor").reportValidity()) return;
  const link = document.createElement("a");
  link.download = `${current.name}.png`;
  link.href = el("poster").toDataURL("image/png");
  link.click();
};
el("copy").onclick = async () => {
  if (!el("editor").reportValidity()) return;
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
el("collect").onclick = () => el("dialog").showModal();
el("cancel-submission").onclick = () => el("dialog").close();
el("submission").onsubmit = event => {
  event.preventDefault();
  const quote = el("quote-input").value.trim(), source = el("source-input").value.trim();
  const errors = submissionErrors(quote, source);
  el("submission-error").textContent = errors.join(" ");
  if (errors.length) return;
  let repo = document.querySelector('meta[name="github-repository"]').content.trim();
  const pages = location.hostname.match(/^([\w-]+)\.github\.io$/i);
  if (!repo && pages) {
    const project = location.pathname.split("/")[1];
    repo = `${pages[1]}/${project && project !== "index.html" ? project : location.hostname}`;
  }
  if (repo) {
    const params = new URLSearchParams({template:"quote.yml", pattern:quote, source});
    location.assign(`https://github.com/${repo}/issues/new?${params}`);
  } else {
    el("submission-error").textContent = "本地预览未关联 GitHub 仓库，请在正式网站投稿。";
  }
};
updateSamples();
refresh(0);
