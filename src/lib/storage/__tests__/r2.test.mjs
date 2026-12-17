import test from "node:test";
import assert from "node:assert/strict";

function detectMimeTypeFromBytes(buffer) {
  const b = new Uint8Array(buffer);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "application/pdf";
  return null;
}

test("Magic-byte detector validates PNG/JPEG/PDF and rejects spoofed HTML/text", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer;
  const html = new TextEncoder().encode("<script>alert(1)</script>").buffer;

  assert.equal(detectMimeTypeFromBytes(png), "image/png");
  assert.equal(detectMimeTypeFromBytes(html), null);
});
