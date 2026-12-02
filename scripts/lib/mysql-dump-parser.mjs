import crypto from "node:crypto";

/**
 * Generates a deterministic valid RFC 4122 v4-formatted UUID from (namespace, legacyId).
 * Guarantees repeated migrations from MySQL produce identical UUIDs and stable foreign keys.
 */
export function deterministicUuid(namespace, legacyId) {
  const hash = crypto
    .createHash("sha256")
    .update(`cic-netzero:${namespace}:${String(legacyId)}`)
    .digest("hex");
  const p1 = hash.slice(0, 8);
  const p2 = hash.slice(8, 12);
  const p3 = `4${hash.slice(13, 16)}`;
  const variantNibble = ((parseInt(hash.slice(16, 18), 16) & 0x3f) | 0x80)
    .toString(16)
    .padStart(2, "0");
  const p4 = `${variantNibble}${hash.slice(18, 20)}`;
  const p5 = hash.slice(20, 32);
  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

/**
 * Parses all INSERT INTO `table` (`col1`, `col2`) VALUES (...),(...); statements
 * from a MariaDB/MySQL dump file into an array of plain JS objects.
 */
export function extractMysqlTableRows(sqlContent, tableName) {
  const regex = new RegExp(
    "INSERT INTO `" + tableName + "`\\s*\\(([^)]+)\\)\\s*VALUES\\s*([\\s\\S]*?);(?=\\r?\\n|$)",
    "g",
  );
  const rows = [];
  let match;

  while ((match = regex.exec(sqlContent)) !== null) {
    const columns = match[1]
      .split(",")
      .map((col) => col.trim().replace(/^`|`$/g, ""));
    const tuples = parseValueTuples(match[2]);
    for (const values of tuples) {
      const row = {};
      for (let i = 0; i < columns.length; i++) {
        row[columns[i]] = values[i] === undefined ? null : values[i];
      }
      rows.push(row);
    }
  }

  return rows;
}

function parseValueTuples(valuesStr) {
  const tuples = [];
  let i = 0;
  const len = valuesStr.length;

  while (i < len) {
    while (i < len && valuesStr[i] !== "(") i++;
    if (i >= len) break;
    i++; // skip '('

    const current = [];
    while (i < len) {
      while (i < len && /\s/.test(valuesStr[i])) i++;
      if (i >= len) break;

      if (valuesStr[i] === "'") {
        i++; // skip opening quote
        let str = "";
        while (i < len) {
          const ch = valuesStr[i];
          if (ch === "\\") {
            const next = valuesStr[i + 1];
            if (next === "n") str += "\n";
            else if (next === "r") str += "\r";
            else if (next === "t") str += "\t";
            else if (next === "0") str += "\0";
            else if (next !== undefined) str += next;
            i += 2;
          } else if (ch === "'" && valuesStr[i + 1] === "'") {
            str += "'";
            i += 2;
          } else if (ch === "'") {
            i++;
            break;
          } else {
            str += ch;
            i++;
          }
        }
        current.push(str);
      } else {
        let token = "";
        while (i < len && valuesStr[i] !== "," && valuesStr[i] !== ")") {
          token += valuesStr[i];
          i++;
        }
        token = token.trim();
        if (token.toUpperCase() === "NULL" || token === "") {
          current.push(null);
        } else if (/^-?\d+(\.\d+)?$/.test(token)) {
          current.push(Number(token));
        } else {
          current.push(token);
        }
      }

      while (i < len && /\s/.test(valuesStr[i])) i++;
      if (valuesStr[i] === ",") {
        i++;
      } else if (valuesStr[i] === ")") {
        i++;
        break;
      }
    }
    tuples.push(current);
  }

  return tuples;
}

export function toNullableNumber(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const cleaned = String(val).trim().replace(",", ".");
  if (cleaned === "") return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function toNullableInt(val) {
  const num = toNullableNumber(val);
  return num === null ? null : Math.trunc(num);
}

export function toNullableString(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === "" ? null : s;
}

export function toNullableTimestamp(val) {
  const s = toNullableString(val);
  if (!s || s.startsWith("0000-00-00")) return null;
  return s.includes("T") ? s : s.replace(" ", "T") + "Z";
}

export function toNullableDate(val) {
  const s = toNullableString(val);
  if (!s || s.startsWith("0000-00-00")) return null;
  return s.slice(0, 10);
}

export function sqlLiteral(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
  if (typeof val === "object") {
    const json = JSON.stringify(val).replace(/'/g, "''");
    return `'${json}'::jsonb`;
  }
  return `'${String(val).replace(/'/g, "''")}'`;
}

export function buildUpsertSql(table, columns, rows, conflictClause) {
  if (!rows.length) return `-- (No rows for cic_netzero.${table})\n`;
  const colList = columns.join(", ");
  const updateCols = columns
    .filter((c) => c !== "id" && c !== "legacy_id" && c !== "legacy_source")
    .map((c) => `${c} = EXCLUDED.${c}`)
    .join(", ");

  const lines = [`-- Table: cic_netzero.${table} (${rows.length} rows)`];
  for (const row of rows) {
    const vals = columns.map((c) => sqlLiteral(row[c])).join(", ");
    lines.push(
      `INSERT INTO cic_netzero.${table} (${colList}) VALUES (${vals}) ON CONFLICT (${conflictClause}) DO UPDATE SET ${updateCols};`,
    );
  }
  lines.push("");
  return lines.join("\n");
}
