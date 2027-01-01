// Cloudflare Worker. Configure SITE_ORIGIN and one provider's secrets on the server.
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!env.SITE_ORIGIN || origin !== env.SITE_ORIGIN) return new Response(null, {status:403});
    const headers = {
      "Access-Control-Allow-Origin":origin, "Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type", "Cache-Control":"no-store", Vary:"Origin"
    };
    const reply = (data,status) => Response.json(data,{status,headers});
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "POST") return reply({},405);
    let input;
    try { input = await request.json(); } catch { return reply({},400); }
    const {text,from,to} = input || {};
    if (typeof text !== "string" || !text.trim() || text.length > 4000 ||
        !["zh","en"].includes(from) || !["zh","en"].includes(to)) return reply({},400);
    try {
      let url, body, readText;
      const auth = {"Content-Type":"application/json"};
      if (env.AZURE_TRANSLATOR_KEY) {
        const lang = code => code === "zh" ? "zh-Hans" : code;
        url = `https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=${lang(from)}&to=${lang(to)}`;
        auth["Ocp-Apim-Subscription-Key"] = env.AZURE_TRANSLATOR_KEY;
        if (env.AZURE_TRANSLATOR_REGION) auth["Ocp-Apim-Subscription-Region"] = env.AZURE_TRANSLATOR_REGION;
        body = [{Text:text}];
        readText = result => result[0]?.translations?.[0]?.text;
      } else if (env.GOOGLE_TRANSLATE_KEY) {
        url = "https://translation.googleapis.com/language/translate/v2";
        auth["X-Goog-Api-Key"] = env.GOOGLE_TRANSLATE_KEY;
        const lang = code => code === "zh" ? "zh-CN" : code;
        body = {q:text,source:lang(from),target:lang(to),format:"text"};
        readText = result => result.data?.translations?.[0]?.translatedText;
      } else return reply({},503);
      const response = await fetch(url,{method:"POST",headers:auth,body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
      if (!response.ok) return reply({},response.status === 429 ? 429 : 502);
      const translated = readText(await response.json());
      return translated?.trim() ? reply({text:translated},200) : reply({},502);
    } catch { return reply({},502); }
  }
};
