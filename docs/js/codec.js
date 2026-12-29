// Share links and share codes. The format, for any other reader or writer (the in-game mod uses Java's
// Deflater/Inflater with nowrap = true):
//   share code = base64url, without padding, of the raw DEFLATE (RFC 1951, no zlib or gzip header) of the
//                UTF-8 JSON of the plan's settings (those that differ from the defaults: themes.js forLink, adoptSettings)
//   share link = the planner's address + "#p=" + share code
// Compression uses the browser's (or Node's) CompressionStream; the rest is plain JavaScript.

export const b64u = {
  enc: u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
};
export async function deflate(str) {
  const s = new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
export async function inflate(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new TextDecoder().decode(await new Response(s).arrayBuffer());
}

// the share code of a plan's settings
export const shareCode = async S => b64u.enc(await deflate(JSON.stringify(S)));
// the code in a share link, or the text itself if it is a bare code; null if it is neither
export function codeIn(text) {
  const t = String(text).trim();
  const m = t.match(/#p=([\w-]+)/);
  if (m) return m[1];
  return /^[\w-]+$/.test(t) ? t : null;
}
// the settings in a share link or code (throws if it isn't one)
export async function readShare(text) {
  const code = codeIn(text);
  if (!code) throw new Error('Not a share link or code.');
  return JSON.parse(await inflate(b64u.dec(code)));
}
