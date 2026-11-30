// Helpers for building HTML strings that end up in dangerouslySetInnerHTML.

/** Escape text so it is safe inside HTML content and quoted attributes. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Only allow http(s), mailto and tel links (blocks javascript:, data:, ...). */
export function safeHref(url: string): string {
  const u = url.trim();
  return /^(https?:|mailto:|tel:|\/|#)/i.test(u) ? u : '#';
}

/** Serialize JSON for a <script type="application/ld+json"> block. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
