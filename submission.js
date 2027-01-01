function submissionErrors(quote, source) {
  const errors = [];
  const length = (quote.normalize("NFC").match(/[\p{L}\p{N}]/gu) || []).length;
  if (length < 30) errors.push(`原句至少需要 30 字，目前 ${length} 字（空格、标点不计）。`);
  if (source !== undefined && (!source.trim() || /^_?No response_?$/i.test(source.trim())))
    errors.push("请填写来源：原帖链接、具体出处，或注明本人原创。");
  return errors;
}
if (typeof module !== "undefined") module.exports = submissionErrors;
