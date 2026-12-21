const PRODUCT_IMAGE_BY_SKU: Record<string, string> = {
  // Engine & Oils
  "MOT-7100-1L": "/products/engine-oil/motul-7100.webp",
  "CAS-PWR-1L": "/products/engine-oil/castrol-power1.webp",
  "SHL-ADV-1L": "/products/engine-oil/shell-advance-ultra.webp",
  "MOT-3000-1L": "/products/engine-oil/motul-3000.webp",

  // Brakes & Clutch
  "HON-BRK-01": "/products/brakes/activa-brake-shoe.webp",
  "BRM-PAD-01": "/products/brakes/brembo-front-disc-brake-pad.webp",
  "BAJ-CLT-150": "/products/brakes/pulsar-150-clutch-plate-set.webp",
  "RE-BRK-CBL": "/products/brakes/royal-enfield-brake-cable.webp",

  // Electricals & Spark Plugs
  "MIN-SPK-8E": "/products/spark-plugs/minda-cr8e.webp",
  "EXD-BAT-5AH": "/products/electricals/exide-xplore-5ah.webp",
  "PHL-LED-H4": "/products/electricals/philips-h4-led-bulb.webp",
  "MIN-HRN-12V": "/products/electricals/uno-minda-horn-set.webp",

  // Tyres & Tubes
  "CEA-TYR-90": "/products/tyres/ceat-zoom-plus.webp",
  "MRF-ZAP-17": "/products/tyres/mrf-nylogrip-zapper.webp",
  "MCH-TUB-18": "/products/tyres/michelin-inner-tube-18.webp",

  // Drivetrain / Transmission
  "HER-CHN-02": "/products/transmission/splendor-chain-sprocket-kit.webp",
  "ROL-CHN-428": "/products/transmission/rolon-brass-drive-chain-428h.webp",

  // Filters
  "YAM-AIR-FZ": "/products/filters/yamaha-fz-air-filter.webp",
  "BSH-OIL-01": "/products/filters/bosch-oil-filter.webp",
  "HER-FUL-01": "/products/filters/hero-fuel-filter.webp",

  // Suspension
  "GAB-SHK-RR": "/products/suspension/gabriel-rear-shock-absorber.webp",
  "END-FRK-SL": "/products/suspension/endurance-front-fork-oil-seal.webp",

  // Accessories
  "STD-MIR-PR": "/products/accessories/studds-side-mirror-pair.webp",
  "STB-GRP-BK": "/products/accessories/steelbird-grip-cover-set.webp",
};

const CATEGORY_FOLDER: Record<string, string> = {
  "engine & oils": "engine-oil",
  "engine": "engine-oil",
  "oils & fluids": "engine-oil",
  "lubricants & oils": "engine-oil",
  "brakes & clutch": "brakes",
  "brakes": "brakes",
  "electricals": "electricals",
  "electrical": "electricals",
  "batteries": "electricals",
  "tyres & tubes": "tyres",
  "tyres": "tyres",
  "wheels & tyres": "tyres",
  "drivetrain": "transmission",
  "transmission": "transmission",
  "filters": "filters",
  "suspension": "suspension",
  "accessories": "accessories",
};

export function getProductImagePath(sku: string, name: string, category: string): string {
  const mapped = PRODUCT_IMAGE_BY_SKU[sku.toUpperCase()];
  if (mapped) return mapped;
  const folder = CATEGORY_FOLDER[category.toLowerCase().trim()] ?? "accessories";
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `/products/${folder}/${slug}.webp`;
}
