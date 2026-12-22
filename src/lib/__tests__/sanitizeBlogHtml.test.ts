import { describe, expect, it } from "vitest";
import { sanitizeBlogHtml } from "@/lib/sanitizeBlogHtml";

describe("sanitizeBlogHtml", () => {
  it("removes everything that can run code or collect input", () => {
    const html = sanitizeBlogHtml(`
      <h2>Title</h2>
      <script>window.__ran = 1</script>
      <img src="x" onerror="window.__ran = 1">
      <a href="javascript:window.__ran = 1">link</a>
      <a href="JaVa&#115;cript:alert(1)">link</a>
      <svg onload="window.__ran = 1"><script>1</script></svg>
      <math><mi href="javascript:alert(1)">x</mi></math>
      <iframe src="https://evil.example"></iframe>
      <object data="x"></object><embed src="x">
      <style>body { display: none }</style>
      <form action="https://evil.example"><input name="password"><button>Sign in</button></form>
    `);

    expect(html).toContain("<h2>Title</h2>");
    expect(html).not.toMatch(
      /<(script|svg|math|iframe|object|embed|style|form|input|button)|\son\w+=|javascript:/i,
    );
  });

  it("keeps normal article markup unchanged", () => {
    const article =
      '<h2 id="why">Why it matters</h2><p>Text with <strong>bold</strong>, <em>italics</em> &amp; <code>code</code>.</p>' +
      '<ul><li>One</li></ul><ol><li>Two</li></ol><blockquote>Quote</blockquote><pre><code>npm run build</code></pre>' +
      '<img src="https://cdn.example/a.jpg" alt="Pump" width="800" height="400">' +
      '<table><thead><tr><th>Asset</th></tr></thead><tbody><tr><td>Pump</td></tr></tbody></table>' +
      '<p><a href="/learn/cmms">Guide</a> <a href="https://example.com" title="Example">Source</a></p>';
    expect(sanitizeBlogHtml(article)).toBe(article);
  });

  it("keeps links that open a new tab and isolates them from the page", () => {
    expect(sanitizeBlogHtml('<a href="https://example.com" target="_blank">Source</a>')).toBe(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Source</a>',
    );
  });

  it("handles missing content", () => {
    expect(sanitizeBlogHtml(null)).toBe("");
    expect(sanitizeBlogHtml(undefined)).toBe("");
  });
});
