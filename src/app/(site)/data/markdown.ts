import hljs from "highlight.js/lib/common";
import { marked } from "marked";
import { sanitizeHtml } from "../utils/sanitizeHtml";

const renderer = new marked.Renderer();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

renderer.code = ({ text, lang }) => {
  const language = lang?.trim().split(/\s+/)[0].toLowerCase();
  if (!language || !/^[a-z0-9_+-]+$/.test(language) || !hljs.getLanguage(language)) {
    return `<pre><code class="hljs">${escapeHtml(text)}</code></pre>`;
  }
  const { value } = hljs.highlight(text, { language, ignoreIllegals: true });
  return `<pre><code class="hljs language-${language}">${value}</code></pre>`;
};

/** Expands CMS shortcodes outside Markdown fenced code blocks. */
export function expandShortcodes(content: string): string {
  let fence = "";

  return content
    .split(/\r?\n/)
    .map((line) => {
      if (fence) {
        const closingFence = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)?.[1];
        if (closingFence?.[0] === fence[0] && closingFence.length >= fence.length) fence = "";
        return line;
      }

      const openingFence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (openingFence && (openingFence[1][0] === "~" || !openingFence[2].includes("`"))) {
        fence = openingFence[1];
        return line;
      }

      if (/^\s*\{\{divider\}\}\s*$/.test(line)) return "<hr>";
      if (/^\s*\{\{spacer\}\}\s*$/.test(line)) return '<div class="blog-spacer"></div>';
      if (/^\s*\{\{spacer-lg\}\}\s*$/.test(line)) return '<div class="blog-spacer blog-spacer-lg"></div>';
      return line;
    })
    .join("\n");
}

function wrapTables(html: string): string {
  return html.replace(/<table>/g, '<div class="blog-table-scroll"><table>').replace(/<\/table>/g, "</table></div>");
}

/** Converts the Markdown of a post or note to sanitized HTML. */
export function renderMarkdown(content: string): string {
  const html = marked(expandShortcodes(content), { async: false, breaks: true, gfm: true, renderer });
  return sanitizeHtml(wrapTables(html));
}
