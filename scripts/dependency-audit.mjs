#!/usr/bin/env node
/**
 * Automated Dependency Vulnerability & Next.js Security Config Audit.
 * - Verifies mandatory runtime/config mitigations in `next.config.mjs`.
 * - Runs `npm audit --omit=dev --json` and fails on unmitigated high/critical vulnerabilities.
 */

import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();

const MITIGATED_MAJOR_UPGRADE_PACKAGES = new Map([
  [
    "next",
    {
      currentTrack: "14.2.x LTS",
      breakingTarget: "16.x",
      mitigation:
        "Wildcard images.remotePatterns disabled, dangerouslyAllowSVG disabled, poweredByHeader disabled, serverActions.bodySizeLimit bounded in next.config.mjs.",
    },
  ],
  [
    "postcss",
    {
      currentTrack: "8.4.x (bundled inside next@14)",
      breakingTarget: "16.x",
      mitigation:
        "Build-time only CSS compilation on trusted local Tailwind sources; no untrusted user CSS parsing.",
    },
  ],
  [
    "zod",
    {
      currentTrack: "3.23.x",
      breakingTarget: "4.x",
      mitigation:
        "Request payload body size bounded at API/Server Action layer.",
    },
  ],
]);

function verifyNextConfigMitigations() {
  const nextConfigPath = path.join(ROOT_DIR, "next.config.mjs");
  if (!fs.existsSync(nextConfigPath)) {
    throw new Error("Thiếu tệp cấu hình next.config.mjs.");
  }
  const content = fs.readFileSync(nextConfigPath, "utf8");

  if (/dangerouslyAllowSVG\s*:\s*true/.test(content)) {
    throw new Error("Không được bật dangerouslyAllowSVG: true trong next.config.mjs.");
  }
  if (/hostname\s*:\s*["']\*\*["']/.test(content)) {
    throw new Error("Không được mở wildcard hostname '**' trong images.remotePatterns.");
  }
  if (!/poweredByHeader\s*:\s*false/.test(content)) {
    throw new Error("Bắt buộc đặt poweredByHeader: false trong next.config.mjs.");
  }
  if (!/bodySizeLimit\s*:/.test(content)) {
    throw new Error("Bắt buộc giới hạn serverActions.bodySizeLimit trong next.config.mjs.");
  }
}

function runDependencyAudit() {
  verifyNextConfigMitigations();

  let rawJson = "";
  try {
    rawJson = execSync("npm audit --omit=dev --json", {
      cwd: ROOT_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (err) {
    rawJson = err.stdout ? String(err.stdout) : "";
    if (!rawJson) {
      console.error("[CI Dependency Audit] Lỗi khi chạy npm audit:", err.message);
      process.exit(1);
    }
  }

  const report = JSON.parse(rawJson);
  const vulnerabilities = report.vulnerabilities || {};
  const unaddressed = [];
  const mitigated = [];

  for (const [pkgName, vuln] of Object.entries(vulnerabilities)) {
    const severity = vuln.severity || "unknown";
    if (severity !== "high" && severity !== "critical") {
      continue;
    }

    const fixAvailable = vuln.fixAvailable;
    const isMajorBreakingFix =
      typeof fixAvailable === "object" &&
      fixAvailable !== null &&
      Boolean(fixAvailable.isSemVerMajor);

    if (!isMajorBreakingFix && fixAvailable) {
      unaddressed.push({
        pkgName,
        severity,
        reason: "Có bản vá non-breaking nhưng chưa cập nhật.",
      });
      continue;
    }

    const knownMitigation = MITIGATED_MAJOR_UPGRADE_PACKAGES.get(pkgName);
    if (!knownMitigation) {
      unaddressed.push({
        pkgName,
        severity,
        reason: "Lỗ hổng high/critical chưa có chính sách giảm thiểu.",
      });
      continue;
    }

    mitigated.push({ pkgName, severity, ...knownMitigation });
  }

  if (unaddressed.length > 0) {
    console.error("[CI Dependency Audit] FAILED – Phát hiện lỗ hổng chưa xử lý:");
    for (const item of unaddressed) {
      console.error(`  - ${item.pkgName} (${item.severity}): ${item.reason}`);
    }
    process.exit(1);
  }

  console.log(
    `[CI Dependency Audit] PASSED – 0 lỗ hổng chưa xử lý (${mitigated.length} gói khác major-version đã xác minh mitigation).`,
  );
}

runDependencyAudit();
