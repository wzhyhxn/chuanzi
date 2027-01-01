const records = document.getElementById("records");
for (const template of builtins) {
  const article = document.createElement("article");
  const quote = document.createElement("blockquote");
  quote.textContent = (template.original || template.pattern).replace(/\{([^{}\n]+)\}/gu, "$1");
  const story = document.createElement("p");
  story.textContent = template.history || "来历待补充。";
  article.append(quote, story);

  if (template.source) {
    const source = document.createElement("p");
    source.textContent = `出处：${template.source}`;
    if (/^https?:\/\/\S+$/i.test(template.source)) {
      const link = document.createElement("a");
      link.href = template.source;
      link.textContent = "查看原帖 ↗";
      source.replaceChildren(link);
    }
    article.append(source);
  }

  const submit = document.createElement("a");
  const issue = new URL("https://github.com/wzhyhxn/chuanzi/issues/new");
  issue.searchParams.set("title", `补充语录来历：${quote.textContent.slice(0,28)}`);
  issue.searchParams.set("template", "history.yml");
  issue.searchParams.set("quote", quote.textContent);
  submit.href = issue.href;
  submit.textContent = "补充来历 ↗";
  article.append(submit);
  records.append(article);
}
