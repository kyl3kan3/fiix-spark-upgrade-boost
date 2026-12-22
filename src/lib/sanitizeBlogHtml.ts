import createDOMPurify, { type WindowLike } from "dompurify";

/**
 * Blog posts arrive as HTML from an outside publishing webhook, and they render on the
 * same origin as the signed-in app. Keep the article markup and drop anything that can
 * run code or collect input.
 */
export function createBlogHtmlSanitizer(view: WindowLike) {
  const purifier = createDOMPurify(view);
  purifier.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.hasAttribute("target")) {
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
  return (html: string | null | undefined): string =>
    purifier.sanitize(html ?? "", {
      USE_PROFILES: { html: true },
      ADD_ATTR: ["target"],
      FORBID_TAGS: ["style", "form", "input", "button", "select", "textarea"],
    });
}

let sanitizeInBrowser: ReturnType<typeof createBlogHtmlSanitizer> | undefined;

export function sanitizeBlogHtml(html: string | null | undefined): string {
  // There is no DOM during the build. scripts/prerender.ts cleans each post before it gets here.
  if (typeof window === "undefined") return html ?? "";
  sanitizeInBrowser ??= createBlogHtmlSanitizer(window);
  return sanitizeInBrowser(html);
}
