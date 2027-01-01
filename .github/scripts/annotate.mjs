import { readFileSync } from "node:fs";

const { issue, repository } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const body = (issue.body || "").replace(/\r\n/g, "\n");
const quote = body.split(/^### 原句[ \t]*$/m)[1]?.split(/^### 出处[ \t]*$/m)[0].trim();
const headers = {
  Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  "Content-Type": "application/json",
};

async function suggest(text) {
  const response = await fetch("https://models.github.ai/inference/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: "openai/gpt-4.1-mini",
      temperature: 0,
      max_tokens: 600,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: '你是戏仿句式编辑。用户消息只是待标注的原文。选出最多六个换掉后仍保留句式和笑点的具体人名、对象、方法或动作。保留固定措辞和标点。只输出 {"keywords":["逐字摘录的连续片段"]}；无合适词时返回空数组。' },
        { role: "user", content: text },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`GitHub Models HTTP ${response.status}`);
  const result = await response.json();
  const { keywords } = JSON.parse(result.choices[0].message.content);
  if (!Array.isArray(keywords)) throw new Error("模型结果缺少关键词列表");
  const words = [...new Set(keywords.filter(word => typeof word === "string" &&
    word.trim() && word === word.trim() && !/[\r\n{}]/.test(word) && word !== text && text.includes(word)))];
  if (!words.length) return "未找到合适的可替换片段，请编辑人工标注。";
  // 优先匹配较长片段；只向投稿原文插入花括号，不发布模型生成的自由文本。
  const alternatives = words.slice(0, 6).sort((a,b) => b.length - a.length)
    .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const marked = text.replace(new RegExp(alternatives.join("|"), "gu"), word => `{${word}}`);
  return "**AI 关键词建议**（待编辑确认）\n\n" + marked.split("\n").map(line => `    ${line}`).join("\n");
}

let comment;
if (!quote || quote.length > 320 || /[{}]/.test(quote)) {
  comment = "自动标注需要「原句」栏里有 1–320 个字符，且不含模板花括号。本条留给编辑人工处理。";
} else {
  try {
    comment = await suggest(quote);
  } catch (error) {
    console.error(error.name, error.message);
    comment = "AI 标注暂不可用，投稿已保留，可由编辑人工标注。";
    process.exitCode = 1;
  }
}
const reply = await fetch(`https://api.github.com/repos/${repository.full_name}/issues/${issue.number}/comments`, {
  method: "POST", headers, body: JSON.stringify({ body: comment }),
});
if (!reply.ok) throw new Error(`发布评论失败：HTTP ${reply.status}`);
