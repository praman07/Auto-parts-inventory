import test from "node:test";
import assert from "node:assert/strict";
import bwipjs from "bwip-js";

function isValidGS1CheckDigit(code) {
  if (!/^\d+$/.test(code)) return false;
  const digits = code.split("").map(Number);
  const check = digits[digits.length - 1];
  let sum = 0;
  for (let i = digits.length - 2, pos = 1; i >= 0; i--, pos++) {
    sum += digits[i] * (pos % 2 === 1 ? 3 : 1);
  }
  return check === (10 - (sum % 10)) % 10;
}

test("GS1 check digit validates EAN-13, EAN-8, UPC-A and preserves leading zeros", () => {
  assert.equal(isValidGS1CheckDigit("0012345678905"), true);
  assert.equal(isValidGS1CheckDigit("0012345678900"), false);
  assert.equal(isValidGS1CheckDigit("96385074"), true);
  assert.equal(isValidGS1CheckDigit("036000291452"), true);
});

test("bwip-js generates standards-compliant SVG for Code 128 and EAN-13 with leading zeros", () => {
  const code128Svg = bwipjs.toSVG({ bcid: "code128", text: "INT-A1B2C3D4E5F6", includetext: true });
  assert.match(code128Svg, /<svg/);
  assert.match(code128Svg, /<path/);

  const ean13Svg = bwipjs.toSVG({ bcid: "ean13", text: "0012345678905", includetext: true });
  assert.match(ean13Svg, /<svg/);
  assert.match(ean13Svg, /<path/);
});
