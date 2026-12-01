// Owner: Person B. Share links: the program travels inside the URL, after "#p=", so a link opens
// the page with that program in the editor. Nothing is sent to any server: the part after "#"
// never leaves the browser. Works for the single dist/index.html file opened from disk too.
//
// Format: "z." + base64url(deflate(UTF-8 text)) when the browser can compress,
//         "u." + base64url(UTF-8 text) otherwise.

export const HASH_PREFIX = "#p=";

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

const canCompress = () => typeof CompressionStream === "function" && typeof DecompressionStream === "function";

/** The program as the text that goes after "#p=". */
export async function encodeProgram(source: string): Promise<string> {
  const bytes = new TextEncoder().encode(source);
  if (canCompress()) return "z." + toBase64Url(await pipe(bytes, new CompressionStream("deflate")));
  return "u." + toBase64Url(bytes);
}

/** The program from the text after "#p=", or null if it can't be read. */
export async function decodeProgram(token: string): Promise<string | null> {
  try {
    const dot = token.indexOf(".");
    const kind = token.slice(0, dot), data = fromBase64Url(token.slice(dot + 1));
    if (kind === "u") return new TextDecoder().decode(data);
    if (kind === "z" && canCompress()) return new TextDecoder().decode(await pipe(data, new DecompressionStream("deflate")));
    return null;
  } catch {
    return null;
  }
}

/** The program in a URL's hash, or null if the hash isn't a share link. */
export async function programFromHash(hash: string): Promise<string | null> {
  return hash.startsWith(HASH_PREFIX) ? decodeProgram(hash.slice(HASH_PREFIX.length)) : null;
}

/** A share link for this page: everything before "#", then "#p=…". */
export async function shareUrl(pageUrl: string, source: string): Promise<string> {
  return pageUrl.split("#")[0] + HASH_PREFIX + (await encodeProgram(source));
}
