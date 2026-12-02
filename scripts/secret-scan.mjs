import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const FORBIDDEN_TRACKED_FILES = [
  /^\.env$/i,
  /^\.env\.(?!example$)/i,
  /\.pem$/i,
  /\.key$/i,
  /id_rsa$/i,
];

const SECRET_PATTERNS = [
  {
    id: "PRIVATE_KEY_BLOCK",
    description: "RSA / EC / OpenSSH Private Key",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    id: "GOOGLE_OAUTH_CLIENT_SECRET",
    description: "Google OAuth Client Secret (GOCSPX-...)",
    regex: /\bGOCSPX-[0-9A-Za-z_-]{16,}\b/,
  },
  {
    id: "GOOGLE_API_KEY",
    description: "Google / Gemini API Key (AIzaSy...)",
    regex: /\bAIzaSy[0-9A-Za-z_-]{33}\b/,
  },
  {
    id: "SUPABASE_SECRET_KEY",
    description: "Supabase Secret / Service Role Key (sb_secret_... / sbp_...)",
    regex: /\b(?:sb_secret_[0-9A-Za-z_-]{20,}|sbp_[0-9a-f]{32,})\b/,
  },
  {
    id: "POSTGRES_CONNECTION_URI",
    description: "Hardcoded PostgreSQL URI with embedded password",
    regex: /postgres(?:ql)?:\/\/[^/\s:@]+:[^@\s"'`]+@[^/\s"'`]+\.[a-z]{2,}/i,
  },
  {
    id: "AWS_ACCESS_KEY_ID",
    description: "AWS Access Key ID (AKIA...)",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    id: "GITHUB_PAT_TOKEN",
    description: "GitHub Personal Access Token (ghp_... / github_pat_...)",
    regex: /\b(?:ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{50,})\b/,
  },
];

const BINARY_OR_SKIPPED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".pdf",
  ".mp4",
  ".webm",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".lock",
]);

function collectCandidateFiles(rootDir) {
  let tracked = [];
  try {
    const raw = execSync("git ls-files --cached --others --exclude-standard", {
      cwd: rootDir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    tracked = raw
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    tracked = [];
  }
  return tracked;
}

export function runSecretScan(rootDir = ROOT_DIR) {
  const findings = [];
  const candidateFiles = collectCandidateFiles(rootDir);

  let gitTrackedSet = new Set();
  try {
    const rawTracked = execSync("git ls-files", {
      cwd: rootDir,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    gitTrackedSet = new Set(
      rawTracked
        .split(/\r?\n/)
        .map((s) => s.trim().replace(/\\/g, "/"))
        .filter(Boolean),
    );
  } catch {
    gitTrackedSet = new Set();
  }

  for (const relPath of candidateFiles) {
    const normalizedRel = relPath.replace(/\\/g, "/");

    if (gitTrackedSet.has(normalizedRel)) {
      for (const forbiddenRegex of FORBIDDEN_TRACKED_FILES) {
        if (forbiddenRegex.test(path.basename(normalizedRel))) {
          findings.push({
            file: normalizedRel,
            rule: "FORBIDDEN_ENV_OR_KEY_FILE",
            detail: `Tệp nhạy cảm "${normalizedRel}" đang bị theo dõi trong Git.`,
          });
        }
      }
    }

    const ext = path.extname(normalizedRel).toLowerCase();
    if (
      BINARY_OR_SKIPPED_EXTENSIONS.has(ext) ||
      normalizedRel === "package-lock.json" ||
      normalizedRel === "scripts/secret-scan.mjs" ||
      normalizedRel.startsWith("tests/")
    ) {
      continue;
    }

    const fullPath = path.join(rootDir, normalizedRel);
    if (!fs.existsSync(fullPath)) continue;

    let content = "";
    try {
      content = fs.readFileSync(fullPath, "utf-8");
    } catch {
      continue;
    }

    for (const rule of SECRET_PATTERNS) {
      if (rule.regex.test(content)) {
        findings.push({
          file: normalizedRel,
          rule: rule.id,
          detail: `${rule.description} phát hiện trong "${normalizedRel}"`,
        });
      }
    }
  }

  return {
    passed: findings.length === 0,
    scannedCount: candidateFiles.length,
    findings,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const result = runSecretScan(ROOT_DIR);
  if (!result.passed) {
    console.error("[CI Secret Scan] FAILED – Phát hiện rò rỉ khóa bí mật:");
    for (const f of result.findings) {
      console.error(`  - [${f.rule}] ${f.file}: ${f.detail}`);
    }
    process.exit(1);
  }
  console.log(
    `[CI Secret Scan] PASSED – Đã quét ${result.scannedCount} tệp, 0 phát hiện rò rỉ secret.`,
  );
}
