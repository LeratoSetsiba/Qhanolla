import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const ROOMS: { code: string; name: string; capacity: number }[] = [
  { code: "R01", name: "Malefiloane",   capacity: 4 },
  { code: "R02", name: "Tlhakoaneng",   capacity: 4 },
  { code: "R03", name: "Phokeng",       capacity: 4 },
  { code: "R04", name: "Tloung",        capacity: 4 },
  { code: "R05", name: "Makhoakhoeng",  capacity: 4 },
  { code: "R06", name: "Hololo",        capacity: 4 },
  { code: "R07", name: "Khatleng",      capacity: 4 },
  { code: "R08", name: "Kholokoe",      capacity: 4 },
  { code: "R09", name: "Koeneng",       capacity: 4 },
  { code: "R10", name: "Taung",         capacity: 4 },
  { code: "R11", name: "Qalo",          capacity: 4 },
  { code: "R12", name: "Tlokeng",       capacity: 4 },
  { code: "R13", name: "Nqoe",          capacity: 4 },
  { code: "R14", name: "Ngoajane",      capacity: 4 },
  { code: "R15", name: "Khukhune",      capacity: 4 },
  { code: "R16", name: "Tebeleng",      capacity: 4 },
];

async function importRooms() {
  for (let i = 0; i < ROOMS.length; i++) {
    const { code, name, capacity } = ROOMS[i];
    await pool.query(
      `INSERT INTO rooms (code, name, capacity, sort_order)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (lower(name))
       DO UPDATE SET code = EXCLUDED.code, capacity = EXCLUDED.capacity, sort_order = EXCLUDED.sort_order`,
      [code, name, capacity, i + 1]
    );
    console.log(`  upsert ${code} ${name}`);
  }
  console.log("Rooms import complete.");
  await pool.end();
}

importRooms().catch((err) => {
  console.error(err);
  process.exit(1);
});
