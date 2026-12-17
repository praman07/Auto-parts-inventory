export type BarcodeSymbology = "CODE-128" | "EAN-13" | "EAN-8" | "UPC-A" | "UPC-E" | "QR";

/**
 * Validates GS1 check digit for EAN-13, EAN-8, and UPC-A.
 * Preserves leading zeros by operating strictly on strings.
 */
export function isValidGS1CheckDigit(code: string): boolean {
  if (!/^\d+$/.test(code)) return false;
  const digits = code.split("").map(Number);
  const check = digits[digits.length - 1];
  let sum = 0;
  for (let i = digits.length - 2, pos = 1; i >= 0; i--, pos++) {
    sum += digits[i] * (pos % 2 === 1 ? 3 : 1);
  }
  const expected = (10 - (sum % 10)) % 10;
  return check === expected;
}

export function validateBarcode(
  rawValue: string,
  symbology: BarcodeSymbology
): { valid: boolean; normalized: string; error?: string } {
  const normalized = rawValue.trim();
  if (!normalized) {
    return { valid: false, normalized, error: "Barcode cannot be empty" };
  }

  switch (symbology) {
    case "EAN-13":
      if (!/^\d{13}$/.test(normalized) || !isValidGS1CheckDigit(normalized)) {
        return { valid: false, normalized, error: "Invalid EAN-13 format or check digit" };
      }
      return { valid: true, normalized };
    case "EAN-8":
      if (!/^\d{8}$/.test(normalized) || !isValidGS1CheckDigit(normalized)) {
        return { valid: false, normalized, error: "Invalid EAN-8 format or check digit" };
      }
      return { valid: true, normalized };
    case "UPC-A":
      if (!/^\d{12}$/.test(normalized) || !isValidGS1CheckDigit(normalized)) {
        return { valid: false, normalized, error: "Invalid UPC-A format or check digit" };
      }
      return { valid: true, normalized };
    case "UPC-E":
      if (!/^\d{6,8}$/.test(normalized)) {
        return { valid: false, normalized, error: "Invalid UPC-E format" };
      }
      return { valid: true, normalized };
    case "CODE-128":
      if (normalized.length < 4 || normalized.length > 64 || !/^[\x20-\x7E]+$/.test(normalized)) {
        return { valid: false, normalized, error: "Invalid CODE-128 ASCII format" };
      }
      return { valid: true, normalized };
    case "QR":
      if (normalized.length > 512) {
        return { valid: false, normalized, error: "QR payload too long" };
      }
      return { valid: true, normalized };
    default:
      return { valid: false, normalized, error: "Unsupported symbology" };
  }
}
