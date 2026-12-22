import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");
const SCHEMA = path.join(process.cwd(), "lib", "schema.sql");

let db: Database.Database | null = null;

export function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma("foreign_keys = ON");
    db.exec(fs.readFileSync(SCHEMA, "utf8"));
  }
  return db;
}

export type Stage = { id: number; name: string; position: number; tone: string };
export type Student = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  program: string;
  stage_id: number;
  stage_name: string;
  stage_tone: string;
  created_at: string;
  theory: number;
  practice: number;
  paid: number;
};
