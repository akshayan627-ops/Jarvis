import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".jarvis-data");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(name: string) {
  ensureDir();
  return path.join(DATA_DIR, name);
}

export function readLocalJson<T>(name: string): T[] {
  try {
    const raw = fs.readFileSync(filePath(name), "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function writeLocalJson<T>(name: string, data: T[]) {
  ensureDir();
  fs.writeFileSync(filePath(name), JSON.stringify(data, null, 2));
}

export function appendToCsv(name: string, row: Record<string, string>) {
  ensureDir();
  const fp = filePath(name);
  const headers = Object.keys(row);
  if (!fs.existsSync(fp)) {
    fs.writeFileSync(fp, headers.join(",") + "\n");
  }
  const line = headers.map((h) => `"${(row[h] || "").replace(/"/g, '""')}"`).join(",");
  fs.appendFileSync(fp, line + "\n");
}

export function readCsvRows(name: string): Record<string, string>[] {
  try {
    const raw = fs.readFileSync(filePath(name), "utf-8");
    const lines = raw.trim().split("\n");
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
    return lines.slice(1).map((line) => {
      const vals = line.match(/(".*?"|[^,]+)/g) || [];
      const row: Record<string, string> = {};
      headers.forEach((h, i) => {
        row[h] = (vals[i] || "").replace(/^"|"$/g, "").trim();
      });
      return row;
    });
  } catch {
    return [];
  }
}
