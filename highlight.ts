const KEYWORDS = new Set([
  "const",
  "let",
  "var",
  "for",
  "if",
  "else",
  "while",
  "function",
  "return",
  "new",
  "of",
  "class",
  "true",
  "false",
  "null",
  "await",
  "async",
  "import",
  "from",
]);

const TOKEN =
  /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.=+\-*/<>%!&|?:])/g;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Tiny JS-ish syntax highlighter. Returns one <span class="code-line"> per line. */
export function highlight(src: string, caret = true): string {
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(src))) {
    if (m.index > last) out += esc(src.slice(last, m.index));
    const tok = m[0];
    let cls = "";
    if (m[1]) cls = "tk-c";
    else if (m[2]) cls = "tk-s";
    else if (m[3]) cls = "tk-n";
    else if (m[4]) {
      if (KEYWORDS.has(tok)) cls = "tk-k";
      else if (src[TOKEN.lastIndex] === "(") cls = "tk-f";
      else if (src[m.index - 1] === ".") cls = "tk-v";
      else if (/^[A-Z]/.test(tok)) cls = "tk-t";
    } else cls = "tk-p";
    out += cls ? `<span class="${cls}">${esc(tok)}</span>` : esc(tok);
    last = TOKEN.lastIndex;
  }
  out += esc(src.slice(last));

  const lines = out.split("\n");
  const lastIdx = lines.length - 1;
  return lines
    .map(
      (l, i) =>
        `<span class="code-line">${l}${caret && i === lastIdx ? '<span class="caret"></span>' : ""}</span>`,
    )
    .join("");
}
