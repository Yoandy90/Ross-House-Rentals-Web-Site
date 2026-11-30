// Route segment config must be literal values (Next.js can't read re-exported `runtime`).
export { default } from './opengraph-image';
export { alt, size, contentType } from './opengraph-image';
export const runtime = 'edge';
