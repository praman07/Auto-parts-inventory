#!/usr/bin/env node
/**
 * Builds the local SQLite database (database.db) from the D1 migrations and
 * fills it with rich sample data so every feature can be exercised locally.
 *
 * Usage: node scripts/seed-local-db.mjs   (or: npm run db:seed)
 */
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DB_PATH = path.join(ROOT, "database.db");
const MIGRATIONS_DIR = path.join(ROOT, "migrations");

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------
let seedState = 20261218;
function rand() {
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const iso = (d) => new Date(d).toISOString();
const now = new Date();
const startOfTodayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
function daysAgo(days, hour = 10, minute = 0) {
  const d = new Date(startOfTodayUtc.getTime() - days * 86400_000 + hour * 3600_000 + minute * 60_000);
  return d;
}
function dateKey(d) {
  return d.toISOString().slice(0, 10);
}
function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password.normalize("NFKC"), salt, 64, {
    N: 16384,
    r: 16,
    p: 1,
    maxmem: 128 * 16384 * 16 * 2,
  }).toString("hex");
  return `${salt}:${key}`;
}
function ean13(sequence) {
  const base = "890" + String(sequence).padStart(9, "0");
  let sum = 0;
  for (let i = base.length - 2, pos = 1; i >= 0; i--, pos++) {
    sum += Number(base[i]) * (pos % 2 === 1 ? 3 : 1);
  }
  const check = (10 - (sum % 10)) % 10;
  return base + String(check);
}

// ---------------------------------------------------------------------------
// Start fresh
// ---------------------------------------------------------------------------
for (const suffix of ["", "-wal", "-shm", "-journal"]) {
  const f = DB_PATH + suffix;
  if (fs.existsSync(f)) fs.rmSync(f);
}
const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA foreign_keys = ON;");

// Apply migrations in order
const migrationFiles = fs
  .readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();
for (const file of migrationFiles) {
  db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
}

function insert(table, row) {
  const cols = Object.keys(row);
  const sql = `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
  db.prepare(sql).run(...cols.map((c) => (row[c] === undefined ? null : row[c])));
}

db.exec("BEGIN");
try {
  // -------------------------------------------------------------------------
  // Users & Accounts (Better Auth compatible)
  // -------------------------------------------------------------------------
  const USER_PASSWORD = "Password123!";
  const ADMIN_PASSWORD = "admin123";
  const users = [
    { id: "usr_owner", name: "Rajinder Singh", email: "owner@bhogalauto.com", password: USER_PASSWORD },
    { id: "usr_manager", name: "Priya Sharma", email: "manager@bhogalauto.com", password: USER_PASSWORD },
    { id: "usr_staff", name: "Aman Verma", email: "staff@bhogalauto.com", password: USER_PASSWORD },
    { id: "usr_cashier", name: "Simran Kaur", email: "cashier@bhogalauto.com", password: USER_PASSWORD },
    { id: "usr_admin", name: "Platform Admin", email: "admin@bhogalauto.com", password: ADMIN_PASSWORD },
    { id: "usr_test", name: "Test Admin", email: "testmail@gmail.com", password: ADMIN_PASSWORD },
  ];
  const createdBase = daysAgo(180, 6, 0);
  for (const u of users) {
    insert("user", {
      id: u.id,
      name: u.name,
      email: u.email,
      emailVerified: 1,
      image: null,
      createdAt: iso(createdBase),
      updatedAt: iso(createdBase),
    });
    insert("account", {
      id: `acc_${u.id}`,
      accountId: u.id,
      providerId: "credential",
      userId: u.id,
      password: hashPassword(u.password),
      createdAt: iso(createdBase),
      updatedAt: iso(createdBase),
    });
  }

  // Platform admin
  insert("platform_admins", {
    id: "padm_1",
    user_id: "usr_admin",
    role: "platform_super_admin",
    mfa_required: 1,
    is_active: 1,
    created_at: iso(createdBase),
    updated_at: iso(createdBase),
  });
  insert("platform_configuration", {
    key: "platform.name",
    value_json: JSON.stringify({ value: "Bhogal Auto SaaS", supportEmail: "support@bhogalauto.com" }),
    updated_by: "usr_admin",
    updated_at: iso(daysAgo(30, 9, 0)),
  });
  insert("platform_configuration", {
    key: "feature_flags",
    value_json: JSON.stringify({ ragEnabled: false, offlineSync: true, whatsappNotifications: false }),
    updated_by: "usr_admin",
    updated_at: iso(daysAgo(12, 11, 30)),
  });

  // -------------------------------------------------------------------------
  // Businesses, settings & memberships
  // -------------------------------------------------------------------------
  const BIZ1 = "biz_bhogal_auto";
  const BIZ2 = "biz_bhogal_spares";
  const BIZ3 = "biz_bhogal_motors";

  const businesses = [
    {
      id: BIZ1,
      name: "Bhogal Auto Service",
      industry_type: "automobile_workshop",
      currency_symbol: "₹",
      timezone: "Asia/Kolkata",
      status: "active",
      created_at: iso(daysAgo(180, 6, 0)),
      updated_at: iso(daysAgo(2, 12, 0)),
    },
    {
      id: BIZ2,
      name: "Bhogal Spares & Accessories",
      industry_type: "spare_parts",
      currency_symbol: "₹",
      timezone: "Asia/Kolkata",
      status: "active",
      created_at: iso(daysAgo(120, 6, 0)),
      updated_at: iso(daysAgo(5, 12, 0)),
    },
    {
      id: BIZ3,
      name: "Bhogal Motors - Koramangala",
      industry_type: "automobile_workshop",
      currency_symbol: "₹",
      timezone: "Asia/Kolkata",
      status: "suspended",
      created_at: iso(daysAgo(60, 6, 0)),
      updated_at: iso(daysAgo(9, 15, 0)),
    },
  ];
  for (const b of businesses) insert("businesses", b);

  for (const b of businesses) {
    insert("business_settings", {
      business_id: b.id,
      oversell_policy: b.id === BIZ2 ? "strict_reject" : "allow_and_flag",
      gst_enabled: 1,
      default_tax_rate_bps: 1800,
      low_stock_default_threshold: 5,
      updated_at: iso(daysAgo(10, 10, 0)),
    });
  }

  const memberships = [
    ["mem_owner_b1", BIZ1, "usr_owner", "role_owner"],
    ["mem_owner_b2", BIZ2, "usr_owner", "role_owner"],
    ["mem_owner_b3", BIZ3, "usr_owner", "role_owner"],
    ["mem_manager_b1", BIZ1, "usr_manager", "role_manager"],
    ["mem_manager_b2", BIZ2, "usr_manager", "role_manager"],
    ["mem_staff_b1", BIZ1, "usr_staff", "role_staff"],
    ["mem_cashier_b1", BIZ1, "usr_cashier", "role_staff"],
  ];
  for (const [id, business_id, user_id, role_id] of memberships) {
    insert("business_memberships", {
      id,
      business_id,
      user_id,
      role_id,
      status: "active",
      created_at: iso(daysAgo(170, 7, 0)),
      updated_at: iso(daysAgo(170, 7, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Catalog: categories & subcategories
  // -------------------------------------------------------------------------
  const biz1CategoryDefs = {
    engine: ["Engine", ["Spark Plug", "Piston", "Cylinder Kit", "Gasket", "Valve Set", "Timing Chain"]],
    brakes: ["Brakes", ["Brake Pads", "Brake Shoes", "Brake Disc", "Brake Drum", "Brake Cable", "Master Cylinder", "Caliper", "Brake Lever"]],
    suspension: ["Suspension", ["Front Fork", "Rear Shock Absorber", "Swing Arm", "Fork Oil Seal"]],
    electrical: ["Electrical", ["Battery", "Headlight", "Tail Light", "Indicator", "Ignition Coil", "Horn", "Wiring Kit"]],
    transmission: ["Transmission", ["Clutch Plate", "Clutch Cable", "Gear Set", "Chain Sprocket Kit"]],
    wheels: ["Wheels & Tyres", ["Front Tyre", "Rear Tyre", "Wheel Rim", "Tyre Tube", "Wheel Bearing"]],
    body: ["Body Parts", ["Mudguard", "Fuel Tank", "Side Panel", "Front Fairing", "Seat", "Mirror", "Handlebar", "Footrest"]],
    filters: ["Filters", ["Air Filter", "Oil Filter", "Fuel Filter"]],
    fluids: ["Oils & Fluids", ["Engine Oil", "Chain Lube", "Brake Fluid", "Coolant", "Fork Oil"]],
    accessories: ["Accessories", ["Phone Mount", "Cover", "Lock", "Tank Bag", "Charger", "Cleaning", "Saddle Bag", "Auxiliary Light"]],
  };
  const cat1 = {};
  const sub1 = {};
  for (const [key, [name, subs]] of Object.entries(biz1CategoryDefs)) {
    const cid = `cat1_${key}`;
    cat1[key] = cid;
    insert("categories", { id: cid, business_id: BIZ1, name, created_at: iso(daysAgo(170, 8, 0)) });
    for (const subName of subs) {
      const slug = subName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      const sid = `sub1_${key}_${slug}`;
      sub1[`${key}:${subName}`] = sid;
      insert("subcategories", {
        id: sid,
        business_id: BIZ1,
        category_id: cid,
        name: subName,
        created_at: iso(daysAgo(170, 8, 5)),
      });
    }
  }

  const biz2CategoryDefs = {
    lubricants: ["Lubricants & Oils", ["Engine Oil", "Chain Lube"]],
    accessories: ["Accessories", ["Cover", "Lock", "Phone Mount", "Cleaning"]],
    tyres: ["Tyres", ["Front Tyre", "Rear Tyre"]],
    batteries: ["Batteries", ["Battery"]],
    spares: ["Spare Parts", ["Spark Plug", "Brake Pads", "Air Filter", "Oil Filter", "Clutch Cable"]],
  };
  const cat2 = {};
  const sub2 = {};
  for (const [key, [name, subs]] of Object.entries(biz2CategoryDefs)) {
    const cid = `cat2_${key}`;
    cat2[key] = cid;
    insert("categories", { id: cid, business_id: BIZ2, name, created_at: iso(daysAgo(110, 8, 0)) });
    for (const subName of subs) {
      const slug = subName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
      const sid = `sub2_${key}_${slug}`;
      sub2[`${key}:${subName}`] = sid;
      insert("subcategories", {
        id: sid,
        business_id: BIZ2,
        category_id: cid,
        name: subName,
        created_at: iso(daysAgo(110, 8, 5)),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Suppliers
  // -------------------------------------------------------------------------
  const sup1Defs = {
    bosch: ["Bosch India Ltd", "Rakesh Nair", "+91 80 4123 8800", "sales@bosch-india.example", "Hosur Road", "Bengaluru", "29AAACB1234A1Z5"],
    ngk: ["NGK Spark Plugs India", "Vikram Malhotra", "+91 124 456 7710", "orders@ngk-india.example", "IMT Manesar", "Gurugram", "06AAACN4567B1Z2"],
    castrol: ["Castrol Lubricants", "Sneha Iyer", "+91 22 6655 1200", "distributor@castrol.example", "Andheri East", "Mumbai", "27AAACC8901C1Z8"],
    motul: ["Motul India", "Arjun Deshmukh", "+91 20 6721 4400", "sales@motul-india.example", "Hinjewadi Phase 2", "Pune", "27AAACM2345D1Z1"],
    exide: ["Exide Industries", "Sourav Banerjee", "+91 33 2357 6000", "batteries@exide.example", "Topsia Road", "Kolkata", "19AAACE6789E1Z4"],
    amaron: ["Amaron Batteries", "Karthik Reddy", "+91 44 4224 8500", "orders@amaron.example", "Guindy Industrial Estate", "Chennai", "33AAACA3456F1Z9"],
    mrf: ["MRF Tyres", "Deepak Menon", "+91 44 2813 2000", "tyres@mrf.example", "Nungambakkam", "Chennai", "33AAACM7890G1Z3"],
    ceat: ["CEAT Limited", "Rohit Patil", "+91 253 220 5000", "dealers@ceat.example", "Satpur MIDC", "Nashik", "27AAACC1234H1Z6"],
    brembo: ["Brembo Brake Systems", "Sandeep Kulkarni", "+91 20 6720 9900", "perf@brembo-india.example", "Chakan MIDC", "Pune", "27AAACB5678J1Z7"],
    minda: ["Uno Minda Group", "Nitin Yadav", "+91 124 403 1100", "electrical@unominda.example", "IMT Manesar", "Gurugram", "06AAACU9012K1Z0"],
    varroc: ["Varroc Engineering", "Pooja Joshi", "+91 240 235 5000", "spares@varroc.example", "Waluj MIDC", "Aurangabad", "27AAACV3456L1Z2"],
  };
  const sup1 = {};
  for (const [key, [name, contact, phone, email, address, city, gst]] of Object.entries(sup1Defs)) {
    const id = `sup1_${key}`;
    sup1[key] = id;
    insert("suppliers", {
      id,
      business_id: BIZ1,
      name,
      contact_person: contact,
      phone,
      email,
      address,
      city,
      gst_number: gst,
      notes: key === "bosch" || key === "brembo" ? "Preferred OEM supplier" : null,
      created_at: iso(daysAgo(165, 9, 0)),
      updated_at: iso(daysAgo(40, 9, 0)),
    });
  }
  const sup2Defs = {
    castrol: ["Castrol Lubricants", "Sneha Iyer", "+91 22 6655 1200", "Mumbai"],
    motul: ["Motul India", "Arjun Deshmukh", "+91 20 6721 4400", "Pune"],
    mrf: ["MRF Tyres", "Deepak Menon", "+91 44 2813 2000", "Chennai"],
    exide: ["Exide Industries", "Sourav Banerjee", "+91 33 2357 6000", "Kolkata"],
    bosch: ["Bosch India Ltd", "Rakesh Nair", "+91 80 4123 8800", "Bengaluru"],
    minda: ["Uno Minda Group", "Nitin Yadav", "+91 124 403 1100", "Gurugram"],
  };
  const sup2 = {};
  for (const [key, [name, contact, phone, city]] of Object.entries(sup2Defs)) {
    const id = `sup2_${key}`;
    sup2[key] = id;
    insert("suppliers", {
      id,
      business_id: BIZ2,
      name,
      contact_person: contact,
      phone,
      email: `${key}@spares.example`,
      address: "Industrial Area",
      city,
      gst_number: `29AAAC${key.toUpperCase()}1234Z5`,
      created_at: iso(daysAgo(108, 9, 0)),
      updated_at: iso(daysAgo(20, 9, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Customers
  // -------------------------------------------------------------------------
  const customerNames = [
    ["Harpreet Singh", "9812345670", "harpreet.singh@example.com", "Sector 22, Chandigarh"],
    ["Meena Kumari", "9876543210", "meena.kumari@example.com", "Model Town, Ludhiana"],
    ["Rahul Sharma", "9811223344", "rahul.sharma@example.com", "Koramangala 5th Block, Bengaluru"],
    ["Anjali Gupta", "9822334455", "anjali.gupta@example.com", "Indiranagar, Bengaluru"],
    ["Mohammed Irfan", "9844556677", "irfan.mohammed@example.com", "Shivajinagar, Bengaluru"],
    ["Deepak Chauhan", "9815566778", "deepak.chauhan@example.com", "Rajouri Garden, Delhi"],
    ["Kavita Rao", "9845667788", "kavita.rao@example.com", "Jayanagar, Bengaluru"],
    ["Suresh Patil", "9822778899", "suresh.patil@example.com", "Kothrud, Pune"],
    ["Neha Kapoor", "9818899001", "neha.kapoor@example.com", "Vasant Kunj, Delhi"],
    ["Arvind Nair", "9847001122", "arvind.nair@example.com", "Whitefield, Bengaluru"],
    ["Gurpreet Kaur", "9814011223", "gurpreet.kaur@example.com", "Amritsar"],
    ["Vikram Malhotra", "9811223345", "vikram.m@example.com", "Gurugram"],
    ["Pooja Reddy", "9845012345", "pooja.reddy@example.com", "HSR Layout, Bengaluru"],
    ["Ajay Kumar", "9871122334", "ajay.kumar@example.com", "Patna"],
    ["Shalini Verma", "9810998877", "shalini.verma@example.com", "Noida"],
    ["Ravi Shankar", "9845099887", "ravi.shankar@example.com", "Malleshwaram, Bengaluru"],
    ["Farida Sheikh", "9820112233", "farida.sheikh@example.com", "Bandra East, Mumbai"],
    ["Manoj Tiwari", "9839887766", "manoj.tiwari@example.com", "Bhopal"],
    ["Sneha Joshi", "9822099887", "sneha.joshi@example.com", "Baner, Pune"],
    ["Tarun Bhatia", "9811122233", "tarun.bhatia@example.com", "Karol Bagh, Delhi"],
    ["Lakshmi Menon", "9847066554", "lakshmi.menon@example.com", "Electronic City, Bengaluru"],
    ["Rohit Deshmukh", "9822334411", "rohit.d@example.com", "Nagpur"],
  ];
  const cust1 = [];
  for (let i = 0; i < customerNames.length; i++) {
    const [name, phone, email, address] = customerNames[i];
    const id = `cus1_${String(i + 1).padStart(2, "0")}`;
    cust1.push({ id, name, phone, email, address });
    insert("customers", {
      id,
      business_id: BIZ1,
      name,
      phone,
      email,
      address,
      notes: i % 5 === 0 ? "Regular service customer" : i % 7 === 0 ? "Prefers WhatsApp updates" : null,
      created_at: iso(daysAgo(150 - i * 4, 10, 0)),
      updated_at: iso(daysAgo(150 - i * 4, 10, 0)),
    });
  }
  const cust2Defs = [
    ["Nikhil Bansal", "9810098100", "nikhil.bansal@example.com", "Sector 18, Noida"],
    ["Ritika Singh", "9845098450", "ritika.singh@example.com", "Koramangala, Bengaluru"],
    ["Imran Khan", "9820098200", "imran.khan@example.com", "Byculla, Mumbai"],
    ["Divya Shetty", "9845098451", "divya.shetty@example.com", "Mangalore"],
    ["Pranav Joshi", "9822098201", "pranav.joshi@example.com", "Pune"],
    ["Sonia Arora", "9811098110", "sonia.arora@example.com", "Ludhiana"],
  ];
  const cust2 = [];
  for (let i = 0; i < cust2Defs.length; i++) {
    const [name, phone, email, address] = cust2Defs[i];
    const id = `cus2_${String(i + 1).padStart(2, "0")}`;
    cust2.push({ id, name, phone, email, address });
    insert("customers", {
      id,
      business_id: BIZ2,
      name,
      phone,
      email,
      address,
      notes: null,
      created_at: iso(daysAgo(100 - i * 7, 11, 0)),
      updated_at: iso(daysAgo(100 - i * 7, 11, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Companies & Vehicles
  // -------------------------------------------------------------------------
  const companyVehicleDefs = [
    ["hero", "Hero MotoCorp", [["splendor", "Splendor Plus", "2020-2026"], ["hf", "HF Deluxe", "2019-2026"], ["passion", "Passion Pro", "2018-2025"]]],
    ["honda", "Honda Motorcycle & Scooter India", [["shine", "Shine 125", "2020-2026"], ["activa", "Activa 6G", "2020-2026"], ["unicorn", "Unicorn 160", "2019-2025"], ["sp125", "SP 125", "2021-2026"]]],
    ["bajaj", "Bajaj Auto", [["pulsar150", "Pulsar 150", "2018-2025"], ["pulsarNS200", "Pulsar NS200", "2020-2026"], ["platina", "Platina 110", "2019-2026"], ["dominar", "Dominar 400", "2019-2025"]]],
    ["tvs", "TVS Motor Company", [["apache160", "Apache RTR 160 4V", "2020-2026"], ["jupiter", "Jupiter 125", "2020-2026"], ["raider", "Raider 125", "2021-2026"]]],
    ["re", "Royal Enfield", [["classic350", "Classic 350", "2021-2026"], ["hunter350", "Hunter 350", "2022-2026"], ["bullet350", "Bullet 350", "2020-2026"], ["himalayan450", "Himalayan 450", "2024-2026"]]],
    ["yamaha", "Yamaha Motor India", [["fzs", "FZ-S FI", "2020-2026"], ["mt15", "MT-15", "2020-2026"], ["r15", "R15 V4", "2022-2026"]]],
    ["suzuki", "Suzuki Motorcycle India", [["access", "Access 125", "2020-2026"], ["gixxer", "Gixxer 155", "2019-2025"]]],
    ["ktm", "KTM India", [["duke200", "Duke 200", "2018-2025"], ["duke390", "Duke 390", "2019-2026"], ["rc390", "RC 390", "2019-2025"]]],
    ["jawa", "Jawa Yezdi Motorcycles", [["jawa42", "Jawa 42", "2019-2025"]]],
    ["ather", "Ather Energy", [["ather450x", "Ather 450X", "2022-2026"]]],
    ["ola", "Ola Electric", [["olas1", "S1 Pro", "2022-2026"]]],
  ];
  const vehicle1 = {};
  const company1 = {};
  for (const [ckey, cname, models] of companyVehicleDefs) {
    const cid = `comp1_${ckey}`;
    company1[ckey] = cid;
    insert("companies", { id: cid, business_id: BIZ1, name: cname, created_at: iso(daysAgo(170, 9, 0)) });
    for (const [vkey, model, year] of models) {
      const vid = `veh1_${vkey}`;
      vehicle1[vkey] = vid;
      insert("vehicles", {
        id: vid,
        business_id: BIZ1,
        company_id: cid,
        model_name: model,
        year_optional: year,
        created_at: iso(daysAgo(170, 9, 5)),
      });
    }
  }
  const biz2Models = [
    ["hero", "Hero MotoCorp", [["splendor", "Splendor Plus"], ["passion", "Passion Pro"]]],
    ["honda", "Honda Motorcycle & Scooter India", [["shine", "Shine 125"], ["activa", "Activa 6G"]]],
    ["bajaj", "Bajaj Auto", [["pulsar150", "Pulsar 150"], ["pulsarNS200", "Pulsar NS200"]]],
    ["tvs", "TVS Motor Company", [["jupiter", "Jupiter 125"], ["apache160", "Apache RTR 160 4V"]]],
    ["re", "Royal Enfield", [["classic350", "Classic 350"], ["hunter350", "Hunter 350"]]],
  ];
  const vehicle2 = {};
  for (const [ckey, cname, models] of biz2Models) {
    const cid = `comp2_${ckey}`;
    insert("companies", { id: cid, business_id: BIZ2, name: cname, created_at: iso(daysAgo(110, 9, 0)) });
    for (const [vkey, model] of models) {
      const vid = `veh2_${vkey}`;
      vehicle2[vkey] = vid;
      insert("vehicles", {
        id: vid,
        business_id: BIZ2,
        company_id: cid,
        model_name: model,
        year_optional: "2020-2026",
        created_at: iso(daysAgo(110, 9, 5)),
      });
    }
  }

  // -------------------------------------------------------------------------
  // Products (business 1)
  // -------------------------------------------------------------------------
  // [categoryKey, subcategoryName, name, partNumber, sku, supplierKey, cost₹, sell₹, stock, threshold, compatible vehicle keys]
  const product1Defs = [
    ["engine", "Spark Plug", "NGK Iridium Spark Plug CR7E", "NGK-CR7E-01", "SKU-NGK-001", "ngk", 380, 549, 48, 8, ["splendor", "shine", "pulsar150"]],
    ["engine", "Spark Plug", "Bosch Nickel Spark Plug WR7DC+", "BOS-WR7DC-02", "SKU-BOS-002", "bosch", 140, 229, 62, 10, ["hf", "passion", "platina"]],
    ["engine", "Piston", "Hero Genuine Piston Kit 97.2mm", "VR-HRO-PIS-03", "SKU-VR-003", "varroc", 620, 899, 7, 8, ["splendor"]],
    ["engine", "Cylinder Kit", "Honda Shine 125 Cylinder Kit", "VR-HON-CYL-04", "SKU-VR-004", "varroc", 2850, 3799, 4, 5, ["shine", "sp125"]],
    ["engine", "Gasket", "Bajaj Pulsar 150 Head Gasket", "VR-BAJ-GSK-05", "SKU-VR-005", "varroc", 240, 399, 35, 8, ["pulsar150"]],
    ["engine", "Valve Set", "Royal Enfield Classic 350 Valve Set", "VR-RE-VLV-06", "SKU-VR-006", "varroc", 980, 1499, 12, 5, ["classic350", "bullet350"]],
    ["engine", "Timing Chain", "Yamaha FZ Timing Chain Kit", "VR-YAM-TMC-07", "SKU-VR-007", "varroc", 540, 799, 9, 5, ["fzs", "mt15"]],
    ["engine", "Timing Chain", "TVS Apache RTR Cam Chain Tensioner", "VR-TVS-TEN-08", "SKU-VR-008", "varroc", 410, 649, 22, 6, ["apache160", "raider"]],
    ["engine", "Valve Set", "KTM Duke 200 Rocker Arm", "VR-KTM-ROC-09", "SKU-VR-009", "varroc", 780, 1199, 6, 5, ["duke200"]],
    ["brakes", "Brake Pads", "Bosch Front Brake Pad - Hero Splendor", "BOS-BP-010", "SKU-BOS-010", "bosch", 210, 349, 44, 10, ["splendor", "hf", "passion"]],
    ["brakes", "Brake Pads", "Bosch Front Brake Pad - Honda Shine", "BOS-BP-011", "SKU-BOS-011", "bosch", 230, 379, 38, 10, ["shine", "sp125", "unicorn"]],
    ["brakes", "Brake Pads", "Brembo Front Brake Pad - Pulsar NS200", "BRM-BP-012", "SKU-BRM-012", "brembo", 890, 1349, 14, 6, ["pulsarNS200", "dominar"]],
    ["brakes", "Brake Pads", "Brembo Rear Brake Pad - KTM Duke 390", "BRM-BP-013", "SKU-BRM-013", "brembo", 990, 1499, 0, 5, ["duke390", "rc390"]],
    ["brakes", "Brake Shoes", "Hero Genuine Rear Brake Shoes - Splendor", "VR-HRO-BS-014", "SKU-VR-014", "varroc", 180, 299, 52, 10, ["splendor", "hf"]],
    ["brakes", "Brake Shoes", "Honda Activa Rear Brake Shoes", "VR-HON-BS-015", "SKU-VR-015", "varroc", 190, 319, 27, 8, ["activa"]],
    ["brakes", "Brake Disc", "TVS Apache RTR Front Brake Disc Rotor", "VR-TVS-BD-016", "SKU-VR-016", "varroc", 1250, 1899, 8, 10, ["apache160"]],
    ["brakes", "Brake Disc", "Royal Enfield Classic 350 Brake Disc", "VR-RE-BD-017", "SKU-VR-017", "varroc", 1480, 2199, 11, 5, ["classic350", "hunter350", "bullet350"]],
    ["brakes", "Brake Drum", "Bajaj Pulsar Rear Brake Drum", "VR-BAJ-BDR-018", "SKU-VR-018", "varroc", 520, 799, 15, 5, ["pulsar150", "platina"]],
    ["brakes", "Brake Cable", "Honda Shine Front Brake Cable", "VR-HON-BC-019", "SKU-VR-019", "varroc", 95, 179, 70, 15, ["shine", "sp125"]],
    ["brakes", "Master Cylinder", "Bajaj Pulsar Master Cylinder Assembly", "VR-BAJ-MC-020", "SKU-VR-020", "varroc", 640, 999, 13, 5, ["pulsar150", "pulsarNS200"]],
    ["brakes", "Brake Lever", "Yamaha R15 Brake Lever Set", "VR-YAM-BL-021", "SKU-VR-021", "varroc", 260, 429, 18, 6, ["r15", "mt15"]],
    ["suspension", "Fork Oil Seal", "Hero Splendor Front Fork Oil Seal Kit", "VR-HRO-FS-022", "SKU-VR-022", "varroc", 160, 279, 40, 10, ["splendor", "hf", "passion"]],
    ["suspension", "Front Fork", "Hero Splendor Front Fork Tube Pair", "VR-HRO-FF-023", "SKU-VR-023", "varroc", 1850, 2699, 5, 5, ["splendor", "passion"]],
    ["suspension", "Rear Shock Absorber", "Royal Enfield Classic Rear Shock Absorber Pair", "VR-RE-RSA-024", "SKU-VR-024", "varroc", 2350, 3499, 9, 5, ["classic350", "bullet350"]],
    ["suspension", "Rear Shock Absorber", "Honda Activa Rear Shock Absorber", "VR-HON-RSA-025", "SKU-VR-025", "varroc", 1150, 1699, 16, 6, ["activa"]],
    ["suspension", "Swing Arm", "Bajaj Pulsar Swing Arm Bush Kit", "VR-BAJ-SWB-026", "SKU-VR-026", "varroc", 180, 299, 24, 8, ["pulsar150", "pulsarNS200"]],
    ["suspension", "Fork Oil Seal", "TVS Jupiter Front Fork Oil Seal", "VR-TVS-FS-027", "SKU-VR-027", "varroc", 150, 249, 31, 8, ["jupiter", "access"]],
    ["suspension", "Rear Shock Absorber", "Yamaha FZ-S Rear Monoshock", "VR-YAM-RSA-028", "SKU-VR-028", "varroc", 1980, 2899, 0, 5, ["fzs", "mt15"]],
    ["electrical", "Battery", "Exide Xplore 12V 5Ah Battery", "EXD-XP5-029", "SKU-EXD-029", "exide", 1250, 1799, 26, 6, ["splendor", "hf", "passion", "platina"]],
    ["electrical", "Battery", "Amaron Pro Rider 12V 9Ah Battery", "AMR-PR9-030", "SKU-AMR-030", "amaron", 1850, 2599, 14, 5, ["pulsar150", "shine", "unicorn"]],
    ["electrical", "Headlight", "Bosch H4 Halogen Headlight Bulb 60/55W", "BOS-H4-031", "SKU-BOS-031", "bosch", 135, 229, 85, 20, []],
    ["electrical", "Headlight", "Uno Minda LED Headlight Assembly - Splendor", "UMD-HL-032", "SKU-UMD-032", "minda", 890, 1349, 19, 6, ["splendor", "hf"]],
    ["electrical", "Tail Light", "Honda Activa Tail Light Assembly", "UMD-TL-033", "SKU-UMD-033", "minda", 370, 599, 12, 5, ["activa"]],
    ["electrical", "Indicator", "Bajaj Pulsar Indicator Set of 4", "UMD-IND-034", "SKU-UMD-034", "minda", 220, 379, 33, 8, ["pulsar150", "pulsarNS200"]],
    ["electrical", "Ignition Coil", "TVS Apache Ignition Coil", "UMD-IC-035", "SKU-UMD-035", "minda", 290, 469, 17, 5, ["apache160", "raider"]],
    ["electrical", "Wiring Kit", "Hero Splendor Wiring Harness", "VR-HRO-WH-036", "SKU-VR-036", "varroc", 620, 949, 8, 10, ["splendor", "passion"]],
    ["electrical", "Horn", "Roots Horn 12V 105dB", "UMD-HRN-037", "SKU-UMD-037", "minda", 280, 449, 29, 8, []],
    ["electrical", "Ignition Coil", "NGK Ignition Coil - Honda Shine", "NGK-IC-038", "SKU-NGK-038", "ngk", 340, 549, 21, 6, ["shine", "unicorn", "sp125"]],
    ["transmission", "Clutch Plate", "Hero Splendor Clutch Plate Set", "VR-HRO-CP-039", "SKU-VR-039", "varroc", 380, 599, 23, 8, ["splendor", "hf", "passion"]],
    ["transmission", "Clutch Plate", "Honda Shine Clutch Plate Kit", "VR-HON-CP-040", "SKU-VR-040", "varroc", 420, 659, 15, 6, ["shine", "sp125", "unicorn"]],
    ["transmission", "Clutch Cable", "Bajaj Pulsar Clutch Cable", "VR-BAJ-CC-041", "SKU-VR-041", "varroc", 85, 159, 66, 15, ["pulsar150", "pulsarNS200"]],
    ["transmission", "Clutch Plate", "Honda Activa Clutch Shoe Assembly", "VR-HON-CS-042", "SKU-VR-042", "varroc", 540, 849, 18, 6, ["activa"]],
    ["transmission", "Gear Set", "TVS Apache RTR Gear Set", "VR-TVS-GS-043", "SKU-VR-043", "varroc", 890, 1349, 4, 5, ["apache160"]],
    ["transmission", "Chain Sprocket Kit", "Hero Splendor Chain Sprocket Kit", "VR-HRO-CSK-044", "SKU-VR-044", "varroc", 620, 949, 28, 8, ["splendor", "hf", "passion"]],
    ["transmission", "Chain Sprocket Kit", "Royal Enfield Classic 350 Chain Sprocket Kit", "VR-RE-CSK-045", "SKU-VR-045", "varroc", 1450, 2199, 10, 5, ["classic350", "hunter350", "bullet350"]],
    ["transmission", "Chain Sprocket Kit", "Yamaha FZ-S Chain Sprocket Kit", "VR-YAM-CSK-046", "SKU-VR-046", "varroc", 690, 1049, 13, 5, ["fzs", "mt15"]],
    ["wheels", "Front Tyre", "MRF Nylogrip Zapper Front Tyre 90/90-17", "MRF-NZ-090-047", "SKU-MRF-047", "mrf", 1850, 2399, 22, 6, ["pulsar150", "fzs", "gixxer"]],
    ["wheels", "Rear Tyre", "MRF Zapper Rear Tyre 120/80-17", "MRF-ZR-120-048", "SKU-MRF-048", "mrf", 2650, 3299, 12, 5, ["pulsarNS200", "duke200", "r15"]],
    ["wheels", "Front Tyre", "CEAT SecuraDrive Front Tyre 80/100-18", "CEA-SD-080-049", "SKU-CEA-049", "ceat", 1520, 1999, 18, 6, ["splendor", "shine", "hunter350"]],
    ["wheels", "Rear Tyre", "CEAT Zoom XL Rear Tyre 100/90-17", "CEA-ZX-100-050", "SKU-CEA-050", "ceat", 2150, 2799, 10, 5, ["pulsar150", "apache160", "gixxer"]],
    ["wheels", "Front Tyre", "Honda Activa Tubeless Tyre 90/90-12", "MRF-ACT-090-051", "SKU-MRF-051", "mrf", 1290, 1699, 25, 8, ["activa", "jupiter", "access"]],
    ["wheels", "Rear Tyre", "CEAT Gripp XL Rear Tyre - Royal Enfield", "CEA-GXL-120-052", "SKU-CEA-052", "ceat", 2890, 3599, 7, 8, ["classic350", "bullet350", "himalayan450"]],
    ["wheels", "Wheel Rim", "Hero Splendor Front Wheel Rim", "VR-HRO-WR-053", "SKU-VR-053", "varroc", 980, 1499, 9, 5, ["splendor", "hf"]],
    ["wheels", "Wheel Rim", "Bajaj Pulsar Rear Alloy Wheel", "VR-BAJ-AW-054", "SKU-VR-054", "varroc", 2250, 3199, 3, 5, ["pulsar150", "pulsarNS200"]],
    ["wheels", "Tyre Tube", "TVS Jupiter Tyre Tube 90/90-12", "MRF-TT-090-055", "SKU-MRF-055", "mrf", 180, 299, 45, 12, ["jupiter", "activa", "access"]],
    ["wheels", "Wheel Bearing", "Hero Splendor Wheel Bearing Kit", "VR-HRO-WB-056", "SKU-VR-056", "varroc", 140, 249, 37, 10, ["splendor", "hf", "passion"]],
    ["body", "Mudguard", "Hero Splendor Front Mudguard Black", "VR-HRO-MG-057", "SKU-VR-057", "varroc", 420, 649, 16, 6, ["splendor", "hf"]],
    ["body", "Fuel Tank", "Honda Shine Fuel Tank", "VR-HON-FT-058", "SKU-VR-058", "varroc", 1850, 2699, 4, 5, ["shine", "sp125"]],
    ["body", "Side Panel", "Bajaj Pulsar 150 Side Panel Pair", "VR-BAJ-SP-059", "SKU-VR-059", "varroc", 980, 1499, 11, 5, ["pulsar150"]],
    ["body", "Front Fairing", "TVS Apache RTR Front Fairing", "VR-TVS-FF-060", "SKU-VR-060", "varroc", 1650, 2399, 6, 5, ["apache160"]],
    ["body", "Mudguard", "Royal Enfield Classic 350 Rear Mudguard Chrome", "VR-RE-MG-061", "SKU-VR-061", "varroc", 1450, 2199, 8, 5, ["classic350", "bullet350"]],
    ["body", "Side Panel", "Honda Activa Front Apron Panel", "VR-HON-AP-062", "SKU-VR-062", "varroc", 890, 1299, 7, 5, ["activa"]],
    ["body", "Seat", "Hero Splendor Seat Cover Black", "VR-HRO-SC-063", "SKU-VR-063", "varroc", 280, 449, 34, 10, ["splendor", "hf", "passion"]],
    ["body", "Mirror", "Yamaha R15 V4 Rear View Mirror Pair", "VR-YAM-MR-064", "SKU-VR-064", "varroc", 520, 799, 20, 6, ["r15", "mt15"]],
    ["body", "Footrest", "Bajaj Pulsar Footrest Rubber Set", "VR-BAJ-FR-065", "SKU-VR-065", "varroc", 160, 279, 42, 12, ["pulsar150", "pulsarNS200", "platina"]],
    ["filters", "Air Filter", "Hero Splendor Air Filter Element", "VR-HRO-AF-066", "SKU-VR-066", "varroc", 135, 229, 58, 15, ["splendor", "hf", "passion"]],
    ["filters", "Oil Filter", "Bosch Oil Filter - Honda Shine", "BOS-OF-067", "SKU-BOS-067", "bosch", 95, 169, 64, 15, ["shine", "sp125", "unicorn"]],
    ["filters", "Air Filter", "Bajaj Pulsar 150 Air Filter", "VR-BAJ-AF-068", "SKU-VR-068", "varroc", 160, 269, 41, 10, ["pulsar150", "pulsarNS200"]],
    ["filters", "Oil Filter", "Royal Enfield Classic 350 Oil Filter", "VR-RE-OF-069", "SKU-VR-069", "varroc", 210, 349, 36, 10, ["classic350", "hunter350", "himalayan450"]],
    ["filters", "Air Filter", "TVS Jupiter Air Filter", "VR-TVS-AF-070", "SKU-VR-070", "varroc", 120, 199, 44, 12, ["jupiter", "access"]],
    ["filters", "Fuel Filter", "Yamaha FZ-S Fuel Filter", "VR-YAM-FF-071", "SKU-VR-071", "varroc", 180, 299, 0, 5, ["fzs", "mt15", "r15"]],
    ["fluids", "Engine Oil", "Castrol Activ 4T 20W-40 Engine Oil 1L", "CAS-ACT-1L-072", "SKU-CAS-072", "castrol", 390, 520, 96, 20, []],
    ["fluids", "Engine Oil", "Motul 7100 10W-40 Fully Synthetic 1L", "MOT-7100-1L-073", "SKU-MOT-073", "motul", 860, 1099, 54, 12, []],
    ["fluids", "Chain Lube", "Castrol Chain Spray Cleaner 500ml", "CAS-CHN-500-074", "SKU-CAS-074", "castrol", 240, 379, 49, 12, []],
    ["fluids", "Brake Fluid", "Motul Brake Fluid DOT 4 500ml", "MOT-DOT4-500-075", "SKU-MOT-075", "motul", 250, 399, 38, 10, []],
    ["fluids", "Coolant", "Castrol Coolant 1L", "CAS-COOL-1L-076", "SKU-CAS-076", "castrol", 210, 329, 32, 10, []],
    ["fluids", "Fork Oil", "Motul Fork Oil 10W 1L", "MOT-FORK-10W-077", "SKU-MOT-077", "motul", 380, 549, 27, 8, []],
    ["fluids", "Engine Oil", "Castrol Power1 15W-50 Engine Oil 1L", "CAS-PWR-1L-078", "SKU-CAS-078", "castrol", 430, 580, 43, 12, []],
    ["fluids", "Chain Lube", "Motul Chain Clean 400ml", "MOT-CCLN-400-079", "SKU-MOT-079", "motul", 420, 629, 30, 8, []],
    ["accessories", "Phone Mount", "Universal Motorcycle Phone Mount", "UMD-PHM-080", "SKU-UMD-080", "minda", 340, 599, 24, 8, []],
    ["accessories", "Cover", "Waterproof Motorcycle Body Cover", "UMD-COV-081", "SKU-UMD-081", "minda", 480, 799, 31, 10, []],
    ["accessories", "Lock", "Universal Helmet Lock Cable", "UMD-LCK-082", "SKU-UMD-082", "minda", 160, 299, 55, 15, []],
    ["accessories", "Tank Bag", "Magnetic Motorcycle Tank Bag", "UMD-TBG-083", "SKU-UMD-083", "minda", 620, 949, 9, 5, []],
    ["accessories", "Charger", "USB Dual Charger 3A Waterproof", "UMD-CHG-084", "SKU-UMD-084", "minda", 280, 449, 47, 12, []],
    ["accessories", "Cleaning", "Microfiber Cleaning Cloth Pack of 3", "UMD-MCF-085", "SKU-UMD-085", "minda", 120, 199, 120, 25, []],
    ["accessories", "Saddle Bag", "Motorcycle Saddle Bag Pair", "UMD-SBG-086", "SKU-UMD-086", "minda", 890, 1349, 6, 8, []],
    ["accessories", "Auxiliary Light", "LED Auxiliary Fog Light Pair", "UMD-FOG-087", "SKU-UMD-087", "minda", 680, 1099, 14, 6, []],
    ["brakes", "Caliper", "Brembo Front Brake Caliper - Pulsar NS200", "BRM-CAL-088", "SKU-BRM-088", "brembo", 4200, 5999, 0, 3, ["pulsarNS200"]],
    ["engine", "Gasket", "Honda Shine Clutch Cover Gasket", "VR-HON-GSK-089", "SKU-VR-089", "varroc", 190, 329, 26, 8, ["shine", "sp125"]],
    ["engine", "Spark Plug", "NGK Iridium Spark Plug CR8E", "NGK-CR8E-090", "SKU-NGK-090", "ngk", 420, 599, 40, 10, ["pulsarNS200", "duke200", "r15"]],
    ["suspension", "Front Fork", "Hero HF Deluxe Front Fork Assembly", "VR-HRO-FF-091", "SKU-VR-091", "varroc", 2150, 2999, 4, 5, ["hf", "passion"]],
    ["electrical", "Battery", "Exide Rider 12V 2.5Ah Battery", "EXD-RD25-092", "SKU-EXD-092", "exide", 780, 1199, 0, 4, ["activa", "jupiter"]],
  ];

  const products1 = [];
  const outOfStock = new Set(["SKU-BRM-013", "SKU-VR-028", "SKU-VR-071", "SKU-BRM-088", "SKU-EXD-092"]);
  for (let i = 0; i < product1Defs.length; i++) {
    const [catKey, subName, name, partNumber, sku, supKey, cost, sell, stock, threshold, compatible] = product1Defs[i];
    const id = `prd1_${String(i + 1).padStart(3, "0")}`;
    const createdAt = daysAgo(160 - (i % 60), 9 + (i % 8), (i * 7) % 60);
    const updatedAt = daysAgo((i * 3) % 25, 11, (i * 11) % 60);
    const universal = compatible.length === 0 ? 1 : 0;
    insert("products", {
      id,
      business_id: BIZ1,
      name,
      description: `${name} — genuine quality replacement part suitable for Indian motorcycles and scooters.`,
      category_id: cat1[catKey],
      subcategory_id: sub1[`${catKey}:${subName}`],
      supplier_id: sup1[supKey],
      sku,
      part_number: partNumber,
      cost_price_minor: cost * 100,
      selling_price_minor: sell * 100,
      stock_quantity: stock,
      low_stock_threshold: threshold,
      is_universal: universal,
      image_r2_key: null,
      version: 1 + ((i * 7) % 4),
      created_at: iso(createdAt),
      updated_at: iso(updatedAt),
    });
    products1.push({ id, name, sku, partNumber, sell, cost, stock, categoryKey: catKey, createdAt, updatedAt });

    // Primary EAN-13 barcode
    insert("product_barcodes", {
      id: `bar1_${String(i + 1).padStart(3, "0")}`,
      business_id: BIZ1,
      product_id: id,
      barcode: ean13(i + 1),
      symbology: "EAN-13",
      is_primary: 1,
      created_at: iso(createdAt),
    });
    // Secondary internal code for a subset
    if (i % 7 === 0) {
      insert("product_barcodes", {
        id: `bar1s_${String(i + 1).padStart(3, "0")}`,
        business_id: BIZ1,
        product_id: id,
        barcode: `INT-${(0xa1b2c3 + i * 9173).toString(16).toUpperCase().padStart(10, "0")}`,
        symbology: "CODE-128",
        is_primary: 0,
        created_at: iso(createdAt),
      });
    }
    // Vehicle compatibility
    for (const vkey of compatible) {
      if (!vehicle1[vkey]) continue;
      insert("product_vehicle_compatibility", {
        id: `pvc1_${i + 1}_${vkey}`,
        business_id: BIZ1,
        product_id: id,
        vehicle_id: vehicle1[vkey],
        created_at: iso(createdAt),
      });
    }
  }
  // Two soft-deleted products to exercise sync tombstones
  for (let d = 0; d < 2; d++) {
    const id = `prd1_del_${d + 1}`;
    insert("products", {
      id,
      business_id: BIZ1,
      name: d === 0 ? "Discontinued Old Model Mirror Pair" : "Discontinued Carburetor Assembly",
      description: "Soft-deleted sample product for sync testing.",
      category_id: cat1[d === 0 ? "body" : "engine"],
      subcategory_id: sub1[d === 0 ? "body:Mirror" : "engine:Gasket"],
      supplier_id: sup1.varroc,
      sku: `SKU-DEL-${d + 1}`,
      part_number: `DEL-00${d + 1}`,
      cost_price_minor: 45000,
      selling_price_minor: 69900,
      stock_quantity: 0,
      low_stock_threshold: 5,
      is_universal: 0,
      image_r2_key: null,
      version: 3,
      created_at: iso(daysAgo(120, 10, 0)),
      updated_at: iso(daysAgo(15 + d, 14, 0)),
      deleted_at: iso(daysAgo(15 + d, 14, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Products (business 2)
  // -------------------------------------------------------------------------
  const product2Defs = [
    ["lubricants", "Engine Oil", "Castrol Activ 4T 20W-40 1L", "B2-CAS-001", "B2-SKU-001", "castrol", 385, 525, 60, 12, []],
    ["lubricants", "Engine Oil", "Motul 7100 10W-40 1L", "B2-MOT-002", "B2-SKU-002", "motul", 845, 1099, 35, 10, []],
    ["lubricants", "Engine Oil", "Castrol Power1 15W-50 1L", "B2-CAS-003", "B2-SKU-003", "castrol", 425, 585, 28, 8, []],
    ["lubricants", "Chain Lube", "Motul Chain Clean 400ml", "B2-MOT-004", "B2-SKU-004", "motul", 415, 629, 22, 6, []],
    ["accessories", "Cover", "Waterproof Motorcycle Body Cover", "B2-UMD-005", "B2-SKU-005", "minda", 470, 799, 25, 8, []],
    ["accessories", "Lock", "Universal Helmet Lock Cable", "B2-UMD-006", "B2-SKU-006", "minda", 155, 299, 48, 12, []],
    ["accessories", "Phone Mount", "Universal Motorcycle Phone Mount", "B2-UMD-007", "B2-SKU-007", "minda", 335, 599, 19, 6, []],
    ["accessories", "Cleaning", "Microfiber Cleaning Cloth Pack of 3", "B2-UMD-008", "B2-SKU-008", "minda", 118, 199, 90, 20, []],
    ["accessories", "Cover", "Magnetic Motorcycle Tank Bag", "B2-UMD-009", "B2-SKU-009", "minda", 610, 949, 5, 5, ["splendor", "shine"]],
    ["tyres", "Front Tyre", "MRF Nylogrip Zapper 90/90-17", "B2-MRF-010", "B2-SKU-010", "mrf", 1820, 2399, 16, 5, ["pulsar150", "pulsarNS200"]],
    ["tyres", "Rear Tyre", "MRF Zapper 120/80-17", "B2-MRF-011", "B2-SKU-011", "mrf", 2620, 3299, 11, 5, ["pulsarNS200", "apache160"]],
    ["tyres", "Front Tyre", "CEAT SecuraDrive 80/100-18", "B2-CEA-012", "B2-SKU-012", "ceat", 1500, 1999, 9, 5, ["splendor", "shine"]],
    ["batteries", "Battery", "Exide Xplore 12V 5Ah Battery", "B2-EXD-013", "B2-SKU-013", "exide", 1240, 1799, 18, 5, ["splendor", "activa"]],
    ["batteries", "Battery", "Amaron Pro Rider 12V 9Ah Battery", "B2-AMR-014", "B2-SKU-014", "amaron", 1820, 2599, 3, 5, ["pulsar150", "shine"]],
    ["spares", "Spark Plug", "NGK Iridium Spark Plug CR7E", "B2-NGK-015", "B2-SKU-015", "ngk", 375, 549, 42, 10, ["splendor", "shine", "pulsar150"]],
    ["spares", "Brake Pads", "Bosch Front Brake Pad - Hero Splendor", "B2-BOS-016", "B2-SKU-016", "bosch", 205, 349, 30, 8, ["splendor", "passion"]],
    ["spares", "Air Filter", "Hero Splendor Air Filter Element", "B2-VR-017", "B2-SKU-017", "bosch", 132, 229, 0, 5, ["splendor"]],
    ["spares", "Oil Filter", "Bosch Oil Filter - Honda Shine", "B2-BOS-018", "B2-SKU-018", "bosch", 92, 169, 50, 12, ["shine", "activa"]],
    ["spares", "Clutch Cable", "Bajaj Pulsar Clutch Cable", "B2-VR-019", "B2-SKU-019", "bosch", 82, 159, 27, 8, ["pulsar150", "pulsarNS200"]],
    ["lubricants", "Engine Oil", "Motul Brake Fluid DOT 4 500ml", "B2-MOT-020", "B2-SKU-020", "motul", 245, 399, 7, 5, []],
  ];
  // Map biz2 supplier keys to biz2 supplier ids (ngk/amaron not present in sup2, fallback to bosch/exide)
  const sup2Map = { castrol: sup2.castrol, motul: sup2.motul, minda: sup2.minda, mrf: sup2.mrf, ceat: sup2.mrf, exide: sup2.exide, amaron: sup2.exide, ngk: sup2.bosch, bosch: sup2.bosch };
  const sub2Lookup = {
    lubricants: { "Engine Oil": "Engine Oil", "Chain Lube": "Chain Lube" },
    accessories: { Cover: "Cover", Lock: "Lock", "Phone Mount": "Phone Mount", Cleaning: "Cleaning" },
    tyres: { "Front Tyre": "Front Tyre", "Rear Tyre": "Rear Tyre" },
    batteries: { Battery: "Battery" },
    spares: { "Spark Plug": "Spark Plug", "Brake Pads": "Brake Pads", "Air Filter": "Air Filter", "Oil Filter": "Oil Filter", "Clutch Cable": "Clutch Cable" },
  };
  const products2 = [];
  for (let i = 0; i < product2Defs.length; i++) {
    const def = product2Defs[i];
    const [cKey, sName, pname, pn, psku, sKey, pCost, pSell, pStock, pThreshold, compat] = def;
    const id = `prd2_${String(i + 1).padStart(3, "0")}`;
    const createdAt = daysAgo(105 - i * 2, 9, (i * 5) % 60);
    const updatedAt = daysAgo((i * 4) % 20, 13, (i * 9) % 60);
    insert("products", {
      id,
      business_id: BIZ2,
      name: pname,
      description: `${pname} — available at Bhogal Spares & Accessories.`,
      category_id: cat2[cKey],
      subcategory_id: sub2[`${cKey}:${sub2Lookup[cKey][sName]}`],
      supplier_id: sup2Map[sKey],
      sku: psku,
      part_number: pn,
      cost_price_minor: pCost * 100,
      selling_price_minor: pSell * 100,
      stock_quantity: pStock,
      low_stock_threshold: pThreshold,
      is_universal: compat.length === 0 ? 1 : 0,
      image_r2_key: null,
      version: 1 + (i % 3),
      created_at: iso(createdAt),
      updated_at: iso(updatedAt),
    });
    products2.push({ id, name: pname, sku: psku, sell: pSell, cost: pCost, stock: pStock, createdAt });
    insert("product_barcodes", {
      id: `bar2_${String(i + 1).padStart(3, "0")}`,
      business_id: BIZ2,
      product_id: id,
      barcode: ean13(500 + i),
      symbology: "EAN-13",
      is_primary: 1,
      created_at: iso(createdAt),
    });
    for (const vkey of compat) {
      if (!vehicle2[vkey]) continue;
      insert("product_vehicle_compatibility", {
        id: `pvc2_${i + 1}_${vkey}`,
        business_id: BIZ2,
        product_id: id,
        vehicle_id: vehicle2[vkey],
        created_at: iso(createdAt),
      });
    }
  }

  // Two products for the suspended business
  const cat3Id = "cat3_general";
  insert("categories", { id: cat3Id, business_id: BIZ3, name: "General Spares", created_at: iso(daysAgo(55, 9, 0)) });
  insert("subcategories", { id: "sub3_misc", business_id: BIZ3, category_id: cat3Id, name: "Misc", created_at: iso(daysAgo(55, 9, 0)) });
  for (let i = 0; i < 2; i++) {
    insert("products", {
      id: `prd3_${i + 1}`,
      business_id: BIZ3,
      name: i === 0 ? "Universal Bike Cover" : "Spark Plug",
      description: null,
      category_id: cat3Id,
      subcategory_id: "sub3_misc",
      supplier_id: null,
      sku: `B3-SKU-${i + 1}`,
      part_number: `B3-PN-${i + 1}`,
      cost_price_minor: 30000,
      selling_price_minor: 49900,
      stock_quantity: 10,
      low_stock_threshold: 5,
      is_universal: 1,
      image_r2_key: null,
      version: 1,
      created_at: iso(daysAgo(50, 9, 0)),
      updated_at: iso(daysAgo(50, 9, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Stock movements: initial ledger entries
  // -------------------------------------------------------------------------
  let movementSeq = 0;
  const addMovement = (m) => {
    movementSeq++;
    insert("stock_movements", {
      id: `mov_${String(movementSeq).padStart(5, "0")}`,
      business_id: m.businessId,
      product_id: m.productId,
      type: m.type,
      quantity: m.quantity,
      reference_id: m.referenceId ?? null,
      notes: m.notes ?? null,
      user_id: m.userId ?? null,
      idempotency_key: m.idempotencyKey ?? null,
      created_at: m.createdAt,
    });
  };
  for (const p of products1) {
    addMovement({
      businessId: BIZ1,
      productId: p.id,
      type: "initial",
      quantity: p.stock + 50,
      notes: "Opening stock",
      userId: "usr_owner",
      createdAt: iso(p.createdAt),
    });
  }
  for (const p of products2) {
    addMovement({
      businessId: BIZ2,
      productId: p.id,
      type: "initial",
      quantity: p.stock + 25,
      notes: "Opening stock",
      userId: "usr_owner",
      createdAt: iso(p.createdAt),
    });
  }
  // A few purchase restocks and adjustments
  for (let i = 0; i < 12; i++) {
    const p = products1[i * 5];
    addMovement({
      businessId: BIZ1,
      productId: p.id,
      type: "purchase",
      quantity: 20 + randInt(0, 20),
      notes: "Restock from supplier",
      userId: "usr_manager",
      idempotencyKey: `seed-restock-${i + 1}-${Date.now()}`,
      createdAt: iso(daysAgo(30 - i * 2, 11, 30)),
    });
  }
  for (let i = 0; i < 5; i++) {
    const p = products1[(i * 9 + 3) % products1.length];
    addMovement({
      businessId: BIZ1,
      productId: p.id,
      type: "adjustment",
      quantity: i % 2 === 0 ? -2 : 3,
      notes: i % 2 === 0 ? "Damaged in storage" : "Cycle count correction",
      userId: "usr_owner",
      idempotencyKey: `seed-adjust-${i + 1}-${Date.now()}`,
      createdAt: iso(daysAgo(20 - i * 3, 17, 15)),
    });
  }

  // -------------------------------------------------------------------------
  // Sales & sale items
  // -------------------------------------------------------------------------
  let saleSeq = 0;
  const saleItemSeq = { n: 0 };
  const sales1 = [];
  const sales2 = [];
  const staffUsers = ["usr_owner", "usr_manager", "usr_staff", "usr_cashier"];

  function createSale({ businessId, products, customers, saleDate, items, status = "completed", userId }) {
    saleSeq++;
    const id = `sale_${businessId === BIZ1 ? "1" : "2"}_${String(saleSeq).padStart(4, "0")}`;
    const total = items.reduce((sum, it) => sum + it.product.sell * 100 * it.qty, 0);
    const idemKey = `seed-sale-${id}`;
    const createdAt = iso(saleDate);
    insert("sales", {
      id,
      business_id: businessId,
      user_id: userId,
      customer_id: customers ? customers.id : null,
      total_amount_minor: total,
      status,
      idempotency_key: idemKey,
      created_at: createdAt,
    });
    for (const it of items) {
      saleItemSeq.n++;
      insert("sale_items", {
        id: `si_${String(saleItemSeq.n).padStart(5, "0")}`,
        business_id: businessId,
        sale_id: id,
        product_id: it.product.id,
        quantity: it.qty,
        unit_price_minor: it.product.sell * 100,
        subtotal_minor: it.product.sell * 100 * it.qty,
        created_at: createdAt,
      });
      addMovement({
        businessId,
        productId: it.product.id,
        type: "sale",
        quantity: -it.qty,
        referenceId: id,
        notes: "Sale",
        userId,
        idempotencyKey: `seed-sale-mov-${id}-${it.product.id}`,
        createdAt,
      });
      if (status === "cancelled") {
        addMovement({
          businessId,
          productId: it.product.id,
          type: "cancellation",
          quantity: it.qty,
          referenceId: id,
          notes: "Sale cancelled — stock restored",
          userId,
          idempotencyKey: `seed-cancel-mov-${id}-${it.product.id}`,
          createdAt: iso(new Date(saleDate.getTime() + 3600_000)),
        });
      } else if (status === "refunded") {
        addMovement({
          businessId,
          productId: it.product.id,
          type: "return",
          quantity: it.qty,
          referenceId: id,
          notes: "Sale refunded — stock returned",
          userId,
          idempotencyKey: `seed-refund-mov-${id}-${it.product.id}`,
          createdAt: iso(new Date(saleDate.getTime() + 2 * 3600_000)),
        });
      }
    }
    return { id, total, createdAt, status, items: items.map((it) => it.product.id) };
  }

  function randomSaleItems(products, count) {
    const chosen = new Set();
    const items = [];
    while (items.length < count) {
      const idx = randInt(0, products.length - 1);
      if (chosen.has(idx)) continue;
      chosen.add(idx);
      // avoid slow-moving / dead-stock products so dead stock panel still has data
      const p = products[idx];
      if (p.categoryKey === "accessories" && rand() < 0.6) continue;
      items.push({ product: p, qty: randInt(1, 3) });
    }
    return items;
  }

  // Today (6 sales)
  const todayHours = [9, 10, 12, 14, 16, 18];
  for (let i = 0; i < 6; i++) {
    const d = daysAgo(0, todayHours[i], randInt(0, 45));
    const s = createSale({
      businessId: BIZ1,
      products: products1,
      customers: i % 3 === 0 ? null : cust1[randInt(0, cust1.length - 1)],
      saleDate: d,
      items: randomSaleItems(products1, randInt(1, 4)),
      userId: staffUsers[i % staffUsers.length],
    });
    sales1.push(s);
  }
  // Yesterday (5 sales)
  for (let i = 0; i < 5; i++) {
    const d = daysAgo(1, 9 + i * 2, randInt(0, 50));
    const s = createSale({
      businessId: BIZ1,
      products: products1,
      customers: i % 4 === 0 ? null : cust1[randInt(0, cust1.length - 1)],
      saleDate: d,
      items: randomSaleItems(products1, randInt(1, 4)),
      userId: staffUsers[randInt(0, staffUsers.length - 1)],
    });
    sales1.push(s);
  }
  // Last 32 days: 1-2 sales per day (~45 sales)
  for (let day = 2; day <= 34; day++) {
    const count = day % 4 === 0 ? 1 : day % 3 === 0 ? 2 : randInt(1, 2);
    for (let j = 0; j < count; j++) {
      const d = daysAgo(day, 9 + randInt(0, 9), randInt(0, 55));
      const s = createSale({
        businessId: BIZ1,
        products: products1,
        customers: rand() < 0.25 ? null : cust1[randInt(0, cust1.length - 1)],
        saleDate: d,
        items: randomSaleItems(products1, randInt(1, 4)),
        userId: staffUsers[randInt(0, staffUsers.length - 1)],
      });
      sales1.push(s);
    }
  }
  // Older sales across previous months (~12)
  for (let m = 0; m < 12; m++) {
    const day = 40 + m * 8 + randInt(0, 4);
    const d = daysAgo(day, 10 + randInt(0, 7), randInt(0, 50));
    const s = createSale({
      businessId: BIZ1,
      products: products1,
      customers: cust1[randInt(0, cust1.length - 1)],
      saleDate: d,
      items: randomSaleItems(products1, randInt(1, 3)),
      userId: staffUsers[randInt(0, staffUsers.length - 1)],
    });
    sales1.push(s);
  }
  // 3 cancelled and 2 refunded sales
  for (let i = 0; i < 3; i++) {
    const d = daysAgo(3 + i * 5, 13 + i, 20);
    const s = createSale({
      businessId: BIZ1,
      products: products1,
      customers: cust1[randInt(0, cust1.length - 1)],
      saleDate: d,
      items: randomSaleItems(products1, 2),
      status: "cancelled",
      userId: "usr_manager",
    });
    sales1.push(s);
  }
  for (let i = 0; i < 2; i++) {
    const d = daysAgo(6 + i * 9, 15 + i, 10);
    const s = createSale({
      businessId: BIZ1,
      products: products1,
      customers: cust1[randInt(0, cust1.length - 1)],
      saleDate: d,
      items: randomSaleItems(products1, 3),
      status: "refunded",
      userId: "usr_owner",
    });
    sales1.push(s);
  }

  // Business 2 sales: 2 today + 12 across last 20 days
  for (let i = 0; i < 2; i++) {
    const d = daysAgo(0, 10 + i * 4, 15);
    const s = createSale({
      businessId: BIZ2,
      products: products2,
      customers: i === 0 ? null : cust2[randInt(0, cust2.length - 1)],
      saleDate: d,
      items: randomSaleItems(products2, randInt(1, 3)),
      userId: i === 0 ? "usr_owner" : "usr_manager",
    });
    sales2.push(s);
  }
  for (let i = 0; i < 12; i++) {
    const d = daysAgo(1 + i * 2, 9 + randInt(0, 7), randInt(0, 50));
    const s = createSale({
      businessId: BIZ2,
      products: products2,
      customers: rand() < 0.2 ? null : cust2[randInt(0, cust2.length - 1)],
      saleDate: d,
      items: randomSaleItems(products2, randInt(1, 3)),
      userId: rand() < 0.5 ? "usr_owner" : "usr_manager",
    });
    sales2.push(s);
  }
  // one cancelled sale in biz2
  {
    const s = createSale({
      businessId: BIZ2,
      products: products2,
      customers: cust2[0],
      saleDate: daysAgo(4, 12, 30),
      items: randomSaleItems(products2, 2),
      status: "cancelled",
      userId: "usr_manager",
    });
    sales2.push(s);
  }

  // Reconcile the stock ledger with each product's intended on-hand quantity so
  // products.stock_quantity always equals SUM(stock_movements.quantity).
  for (const p of [...products1, ...products2]) {
    const { net } = db
      .prepare(`SELECT COALESCE(SUM(quantity), 0) AS net FROM stock_movements WHERE product_id = ?`)
      .get(p.id);
    const delta = p.stock - Number(net);
    if (delta === 0) continue;
    addMovement({
      businessId: p.id.startsWith("prd2_") ? BIZ2 : BIZ1,
      productId: p.id,
      type: "adjustment",
      quantity: delta,
      notes: "Opening ledger reconciliation",
      userId: "usr_owner",
      idempotencyKey: `seed-reconcile-${p.id}`,
      createdAt: iso(daysAgo(60, 8, 0)),
    });
  }

  // Sync operations for some sales (so replay/idempotency is testable)
  for (let i = 0; i < Math.min(10, sales1.length); i++) {
    const s = sales1[i];
    insert("sync_operations", {
      id: `sync_sale_${i + 1}`,
      business_id: BIZ1,
      idempotency_key: `seed-sale-${s.id}`,
      entity_type: "sale",
      entity_id: s.id,
      operation_type: "sale.create",
      status: "applied",
      result_json: JSON.stringify({ saleId: s.id, totalAmountMinor: s.total }),
      client_timestamp: iso(s.createdAt),
      created_at: iso(s.createdAt),
    });
  }

  // -------------------------------------------------------------------------
  // Workshop jobs / appointments (business 1)
  // -------------------------------------------------------------------------
  const jobNotes = [
    "Full service — oil change, filter replacement, chain lubrication",
    "Front brake pads worn out, replace and bleed brakes",
    "Clutch slipping at high RPM, inspect clutch plates",
    "Engine overheating, check coolant and radiator fan",
    "Rear tyre puncture, replace tube and balance wheel",
    "Battery not holding charge, test and replace if needed",
    "Strange noise from front suspension over speed breakers",
    "Headlight dim, inspect wiring and replace bulb",
    "General checkup before long ride",
    "Chain sprocket replacement and alignment",
    "Starting trouble in the morning, inspect spark plug",
    "Handlebar vibration at 60 kmph, check wheel balancing",
  ];
  const jobStatuses = [
    ...Array(9).fill("pending"),
    ...Array(6).fill("in_progress"),
    ...Array(9).fill("completed"),
    ...Array(3).fill("cancelled"),
  ];
  let jobSeq = 0;
  for (const status of jobStatuses) {
    jobSeq++;
    const cust = cust1[jobSeq % cust1.length];
    const vehKeys = Object.keys(vehicle1);
    const vehId = vehicle1[vehKeys[(jobSeq * 5) % vehKeys.length]];
    let scheduled;
    if (status === "pending") scheduled = daysAgo(-randInt(0, 7), 10 + randInt(0, 6), 0);
    else if (status === "in_progress") scheduled = daysAgo(0, 9 + randInt(0, 5), 30);
    else if (status === "completed") scheduled = daysAgo(randInt(1, 25), 10 + randInt(0, 6), 0);
    else scheduled = daysAgo(randInt(3, 18), 11 + randInt(0, 4), 0);
    const linkedSale = status === "completed" && rand() < 0.5 ? sales1[(jobSeq * 3) % sales1.length].id : null;
    insert("workshop_jobs", {
      id: `job1_${String(jobSeq).padStart(3, "0")}`,
      business_id: BIZ1,
      customer_id: cust.id,
      vehicle_id: vehId,
      sale_id: linkedSale,
      status,
      notes: jobNotes[(jobSeq - 1) % jobNotes.length],
      scheduled_at: iso(scheduled),
      created_at: iso(daysAgo(randInt(10, 40), 9, 0)),
      updated_at: iso(scheduled),
    });
  }
  // five jobs for business 2
  const job2Statuses = ["pending", "pending", "in_progress", "completed", "cancelled"];
  for (let i = 0; i < 5; i++) {
    const cust = cust2[i % cust2.length];
    const vehKeys = Object.keys(vehicle2);
    insert("workshop_jobs", {
      id: `job2_${String(i + 1).padStart(3, "0")}`,
      business_id: BIZ2,
      customer_id: cust.id,
      vehicle_id: vehicle2[vehKeys[i % vehKeys.length]],
      sale_id: null,
      status: job2Statuses[i],
      notes: "Spares fitting and basic checkup",
      scheduled_at: iso(daysAgo(i - 2, 11, 0)),
      created_at: iso(daysAgo(8 + i, 9, 0)),
      updated_at: iso(daysAgo(1, 11, 0)),
    });
  }

  // -------------------------------------------------------------------------
  // Daily records (last 14 days, derived from completed sales)
  // -------------------------------------------------------------------------
  function buildDailyRecords(businessId, sales, closedBy) {
    const byDate = new Map();
    for (const s of sales) {
      if (s.status !== "completed") continue;
      const key = dateKey(new Date(s.createdAt));
      byDate.set(key, (byDate.get(key) ?? 0) + s.total);
    }
    for (let i = 0; i <= 14; i++) {
      const d = daysAgo(i, 20, 0);
      const key = dateKey(d);
      if (!byDate.has(key) && i > 2) continue;
      const totalMinor = byDate.get(key) ?? 0;
      const isToday = i === 0;
      insert("daily_records", {
        id: `dr_${businessId}_${key}`,
        business_id: businessId,
        date: key,
        total_sales_minor: totalMinor,
        total_profit_minor: Math.round(totalMinor * 0.22),
        cash_in_hand_minor: isToday ? Math.round(totalMinor * 0.45) : 50000 + Math.round(totalMinor * 0.1),
        status: isToday ? "open" : "closed",
        closed_at: isToday ? null : iso(daysAgo(i, 21, 0)),
        closed_by: isToday ? null : closedBy,
        created_at: iso(daysAgo(i, 8, 0)),
      });
    }
  }
  buildDailyRecords(BIZ1, sales1, "usr_owner");
  buildDailyRecords(BIZ2, sales2, "usr_owner");

  // -------------------------------------------------------------------------
  // Audit logs
  // -------------------------------------------------------------------------
  const auditTemplates = [
    ["product.create", "product", "Created new product"],
    ["product.update", "product", "Updated selling price"],
    ["inventory.adjust", "product", "Stock adjustment applied"],
    ["sale.create", "sale", "Recorded a POS sale"],
    ["sale.cancel", "sale", "Cancelled a sale and restored stock"],
    ["settings.update", "business_settings", "Updated GST settings"],
    ["supplier.create", "supplier", "Added new supplier"],
    ["customer.create", "customer", "Added new customer"],
    ["job.update", "workshop_jobs", "Updated job status"],
  ];
  for (let i = 0; i < 24; i++) {
    const [action, entity, detail] = auditTemplates[i % auditTemplates.length];
    const biz = i % 4 === 0 ? BIZ2 : BIZ1;
    {
      insert("audit_logs", {
        id: `audit_${String(i + 1).padStart(3, "0")}`,
        business_id: biz,
        user_id: staffUsers[i % staffUsers.length],
        action,
        entity_type: entity,
        entity_id: entity === "product" ? products1[i % products1.length].id : null,
        details_json: JSON.stringify({ message: detail, source: "seed" }),
        created_at: iso(daysAgo(i * 1.3, 10 + (i % 8), (i * 13) % 60)),
      });
    }
  }
  // platform audit logs
  insert("platform_admin_audit_logs", {
    id: "paudit_1",
    admin_user_id: "usr_admin",
    action: "platform.business.suspend",
    target_type: "business",
    target_id: BIZ3,
    reason: "KYC documents pending verification",
    metadata_json: JSON.stringify({ previousStatus: "active" }),
    ip_address: "203.0.113.10",
    created_at: iso(daysAgo(9, 15, 0)),
  });
  insert("platform_admin_audit_logs", {
    id: "paudit_2",
    admin_user_id: "usr_admin",
    action: "platform.config.update",
    target_type: "platform_configuration",
    target_id: "feature_flags",
    reason: "Disabled RAG flags for local rollout",
    metadata_json: JSON.stringify({ ragEnabled: false }),
    ip_address: "203.0.113.10",
    created_at: iso(daysAgo(12, 11, 30)),
  });
  insert("platform_admin_audit_logs", {
    id: "paudit_3",
    admin_user_id: "usr_admin",
    action: "platform.business.read",
    target_type: "business",
    target_id: null,
    reason: "Monthly review of active businesses",
    metadata_json: null,
    ip_address: "203.0.113.10",
    created_at: iso(daysAgo(2, 10, 0)),
  });

  // -------------------------------------------------------------------------
  // R2 metadata & knowledge documents (future RAG tables)
  // -------------------------------------------------------------------------
  const r2Defs = [
    ["r2_1", "businesses/biz_bhogal_auto/products/spark-plug.jpg", "product_image", "image/jpeg", 184320, "business"],
    ["r2_2", "businesses/biz_bhogal_auto/products/brake-pad.jpg", "product_image", "image/jpeg", 212992, "business"],
    ["r2_3", "businesses/biz_bhogal_auto/invoices/inv-2026-001.pdf", "invoice", "application/pdf", 92160, "private"],
    ["r2_4", "businesses/biz_bhogal_auto/knowledge/hero-splendor-service-manual.pdf", "knowledge_doc", "application/pdf", 524288, "business"],
    ["r2_5", "businesses/biz_bhogal_auto/knowledge/honda-activa-maintenance-guide.pdf", "knowledge_doc", "application/pdf", 412672, "business"],
    ["r2_6", "businesses/biz_bhogal_spares/products/engine-oil.jpg", "product_image", "image/jpeg", 156672, "business"],
  ];
  for (const [id, key, fileType, mime, size, access] of r2Defs) {
    insert("r2_objects", {
      id,
      business_id: key.includes(BIZ2) ? BIZ2 : BIZ1,
      object_key: key,
      file_type: fileType,
      mime_type: mime,
      size_bytes: size,
      uploaded_by: "usr_owner",
      access_level: access,
      created_at: iso(daysAgo(20, 11, 0)),
    });
  }
  insert("knowledge_documents", {
    id: "kdoc_1",
    business_id: BIZ1,
    r2_object_id: "r2_4",
    title: "Hero Splendor Plus Service Manual",
    processing_status: "completed",
    embedding_model: "text-embedding-3-small",
    embedding_dimensions: 1536,
    created_at: iso(daysAgo(18, 11, 0)),
    updated_at: iso(daysAgo(18, 11, 10)),
  });
  insert("knowledge_documents", {
    id: "kdoc_2",
    business_id: BIZ1,
    r2_object_id: "r2_5",
    title: "Honda Activa 6G Maintenance Guide",
    processing_status: "pending",
    embedding_model: null,
    embedding_dimensions: null,
    created_at: iso(daysAgo(5, 11, 0)),
    updated_at: iso(daysAgo(5, 11, 0)),
  });
  const chunkDefs = [
    ["chunk_1", "kdoc_1", 0, "Engine oil capacity for Hero Splendor Plus is 0.85 litres. Replace every 6,000 km or 6 months."],
    ["chunk_2", "kdoc_1", 1, "Recommended spark plug gap is 0.6-0.7 mm. Use NGK CR7E or equivalent."],
    ["chunk_3", "kdoc_1", 2, "Valve clearance: intake 0.04-0.07 mm, exhaust 0.04-0.07 mm when engine is cold."],
    ["chunk_4", "kdoc_1", 3, "Chain slack should be 25-35 mm at the tightest point. Lubricate every 500 km."],
  ];
  for (const [id, docId, idx, content] of chunkDefs) {
    insert("document_chunks", {
      id,
      business_id: BIZ1,
      document_id: docId,
      chunk_index: idx,
      content,
      vector_id: null,
      created_at: iso(daysAgo(18, 11, 5)),
    });
  }
  insert("document_ingestion_jobs", {
    id: "ing_1",
    business_id: BIZ1,
    document_id: "kdoc_1",
    status: "completed",
    retry_count: 0,
    last_error: null,
    created_at: iso(daysAgo(18, 11, 0)),
    updated_at: iso(daysAgo(18, 11, 10)),
  });
  insert("document_ingestion_jobs", {
    id: "ing_2",
    business_id: BIZ1,
    document_id: "kdoc_2",
    status: "queued",
    retry_count: 0,
    last_error: null,
    created_at: iso(daysAgo(5, 11, 0)),
    updated_at: iso(daysAgo(5, 11, 0)),
  });

  // A little rate-limit history
  insert("rate_limits", { key: "rl:products:read:biz_bhogal_auto:usr_owner", window_start: Math.floor(now.getTime() / 1000) - 30, count: 4 });

  db.exec("COMMIT");
} catch (err) {
  db.exec("ROLLBACK");
  db.close();
  console.error("Seed failed, rolled back:", err);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
const tables = [
  "user",
  "account",
  "platform_admins",
  "businesses",
  "business_memberships",
  "categories",
  "subcategories",
  "suppliers",
  "customers",
  "companies",
  "vehicles",
  "products",
  "product_barcodes",
  "product_vehicle_compatibility",
  "sales",
  "sale_items",
  "stock_movements",
  "workshop_jobs",
  "daily_records",
  "audit_logs",
  "r2_objects",
  "knowledge_documents",
  "document_chunks",
  "document_ingestion_jobs",
  "sync_operations",
];
console.log(`\nCreated ${DB_PATH}`);
for (const t of tables) {
  const { c } = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get();
  console.log(`  ${String(c).padStart(5)}  ${t}`);
}
db.close();

// Keep the Wrangler local D1 copy in sync with database.db when it already exists.
const localD1Dir = path.join(ROOT, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject");
if (fs.existsSync(localD1Dir)) {
  const d1Files = fs.readdirSync(localD1Dir).filter((f) => f.endsWith(".sqlite") && f !== "metadata.sqlite");
  for (const file of d1Files) {
    for (const suffix of ["-wal", "-shm"]) {
      const sidecar = path.join(localD1Dir, file + suffix);
      if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
    }
    fs.copyFileSync(DB_PATH, path.join(localD1Dir, file));
  }
  if (d1Files.length > 0) {
    console.log(`\nSynced database.db -> Wrangler local D1 (${d1Files.length} file${d1Files.length > 1 ? "s" : ""})`);
  }
}

console.log("\nDemo logins (email / password):");
console.log("  owner@bhogalauto.com   / Password123!   (owner of all 3 businesses)");
console.log("  manager@bhogalauto.com / Password123!   (manager: Bhogal Auto + Spares)");
console.log("  staff@bhogalauto.com   / Password123!   (staff: Bhogal Auto)");
console.log("  cashier@bhogalauto.com / Password123!   (staff: Bhogal Auto)");
console.log("  admin@bhogalauto.com   / Admin@12345    (platform super admin)");
