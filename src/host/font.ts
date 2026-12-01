// Owner: Person B. 8×8 bitmap font: ASCII 32–126 plus æ ø å Æ Ø Å — CONTRACT.md §6.
// TODO(B, Step 3): fill in the glyphs. Until then text draws nothing.

/**
 * The 8 rows of a character, top to bottom. Bit 0x80 is the leftmost pixel.
 * Returns null if the font has no glyph for it (the caller then draws "?").
 */
export function glyph(ch: string): readonly number[] | null {
  return null;
}
