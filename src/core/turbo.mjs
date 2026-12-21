import { pageDiff, formatPage } from "./page-model.mjs";

// Turbo-style batched actions for TAURIGHT's existing Patchright sessions.
// Inspired by Tthanh2k6/turbo-browser-mcp (MIT).
export async function turboInspect(b, { onlyChanged = false, maxChars = 6000 } = {}) {
  if (!Number.isInteger(maxChars) || maxChars < 200 || maxChars > 100000) throw Error("invalid maxChars");
  await b.settle();
  const next = await b.snapshot(), before = b.shown;
  b.shown = next;
  return (onlyChanged && before
    ? JSON.stringify({url: next.url, title: next.title, changes: pageDiff(before, next) || {}})
    : formatPage(next)).slice(0, maxChars);
}

export async function turboFill(b, fields) {
  if (!Array.isArray(fields) || !fields.length || fields.length > 50) throw Error("fields must contain 1-50 entries");
  const completed = [];
  for (const field of fields) {
    const current = await b.snapshot();
    const e = b.currentElement(field.element, current);
    const action = field.file !== undefined ? "upload" : field.option !== undefined ? "select" : "type";
    const value = field.file ?? field.option ?? field.value;
    if (typeof value !== "string") throw Error("field value must be a string");
    const ms = await b.act({tool: action, target: e.i, value});
    completed.push({element: field.element, action, ms});
  }
  await b.settle();
  return {completed, url: b.page.url()};
}

export async function turboBatch(b, steps, {allowSubmit = false, returnSnapshot = false, maxChars = 6000} = {}) {
  if (!Array.isArray(steps) || !steps.length || steps.length > 30) throw Error("steps must contain 1-30 entries");
  const completed = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    try {
      if (s.action === "open") completed.push({step: i, ...await b.open(s.url)});
      else if (s.action === "inspect") completed.push({step: i, snapshot: await turboInspect(b, {onlyChanged: !!s.onlyChanged, maxChars})});
      else if (s.action === "fill") completed.push({step: i, ...await turboFill(b, s.fields)});
      else if (["click","type","press_enter","press_key","select","hover","scroll","back","forward"].includes(s.action)) {
        if (s.action === "click" && !allowSubmit) {
          const current = await b.snapshot();
          const el = b.currentElement(s.element, current);
          const name = String(el.label || "") + " " + String(el.text || "");
          if (/(submit|publish|pay|purchase|send|confirm|save|delete|제출|발행|결제|전송|확인|저장|삭제)/i.test(name)) {
            throw Error("final submission blocked (allow_submit required)");
          }
        }
        completed.push({step: i, ...await b.actOn({action:s.action, element:s.element, value:s.value, key:s.key})});
      } else throw Error("unsupported action: " + s.action);
    } catch (e) {
      return {ok:false, failedStep:i, error:String(e.message || e), completed};
    }
  }
  return {ok:true, completed, ...(returnSnapshot ? {snapshot:await turboInspect(b,{maxChars})} : {})};
}
