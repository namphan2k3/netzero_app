import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DEPLOY_DIR = path.resolve(__dirname, "../../deploy/viettel");

function readDeployFile(name: string): string {
  const full = path.join(DEPLOY_DIR, name);
  expect(fs.existsSync(full), `Missing deploy file: ${name}`).toBe(true);
  return fs.readFileSync(full, "utf8");
}

describe("Phase 5C Viettel Self-Host Deployment Isolation & Cutover Readiness", () => {
  it("contains all 7 isolated Viettel operational artifacts", () => {
    const expected = [
      "cic-web-netzero.service",
      "docker-compose.netzero-auth.yml",
      "apache-app.netzero2050.vn.conf",
      "backup-netzero.sh",
      "deploy-release.sh",
      "env.production.example",
      "README.md",
    ];
    for (const file of expected) {
      expect(fs.existsSync(path.join(DEPLOY_DIR, file))).toBe(true);
    }
  });

  it("isolates systemd service on user netzeroweb and loopback port 3011 with hardening", () => {
    const svc = readDeployFile("cic-web-netzero.service");
    expect(svc).toContain("User=netzeroweb");
    expect(svc).toContain("Environment=NODE_ENV=production");
    expect(svc).toContain("Environment=PORT=3011");
    expect(svc).toContain("-H 127.0.0.1 -p 3011");
    expect(svc).toContain("NoNewPrivileges=true");
    expect(svc).not.toContain("3010");
    expect(svc).not.toContain("robotweb");
  });

  it("isolates GoTrue container on port 9997 and dedicated database cic_netzero_auth", () => {
    const compose = readDeployFile("docker-compose.netzero-auth.yml");
    expect(compose).toContain("container_name: supabase-auth-netzero");
    expect(compose).toContain('"127.0.0.1:9997:9999"');
    expect(compose).toContain("/cic_netzero_auth?search_path=auth");
    expect(compose).toContain("https://app.netzero2050.vn");
    expect(compose).not.toContain("9998");
    expect(compose).not.toContain("cic_robotics_auth");
  });

  it("configures Apache VirtualHost for app.netzero2050.vn proxying 3011 and /storage/v1/ with 10MB cap", () => {
    const conf = readDeployFile("apache-app.netzero2050.vn.conf");
    expect(conf).toContain("ServerName app.netzero2050.vn");
    expect(conf).toContain("LimitRequestBody 10485760");
    expect(conf).toContain("ProxyPass /storage/v1/ http://127.0.0.1:8000/storage/v1/");
    expect(conf).toContain("ProxyPass / http://127.0.0.1:3011/");
    expect(conf).toContain("Strict-Transport-Security");
    expect(conf).not.toContain("ProxyPass /rest/v1/");
    expect(conf).not.toContain("ProxyPass /auth/v1/");
  });

  it("provides daily schema-isolated backup with SHA-256 verification and 14-day retention", () => {
    const backup = readDeployFile("backup-netzero.sh");
    expect(backup).toContain("--schema=cic_netzero");
    expect(backup).toContain("-d cic_netzero_auth");
    expect(backup).toContain("sha256sum -c SHA256SUMS");
    expect(backup).toContain("RETENTION_DAYS:-14");
  });

  it("enforces production env validation, migrations, healthcheck & --rollback in deploy-release.sh", () => {
    const deploy = readDeployFile("deploy-release.sh");
    expect(deploy).toContain("--rollback");
    expect(deploy).toContain("npm run db:migrate");
    expect(deploy).toContain("npm run build");
    expect(deploy).toContain("http://127.0.0.1:3011/api/health");
    expect(deploy).toContain("DATA_SOURCE");
    expect(deploy).toContain("ADMIN_SESSION_SECRET");
    expect(deploy).toContain("CUSTOMER_SESSION_SECRET");
  });

  it("ships placeholder-only env.production.example and complete 2-stage Cutover Runbook", () => {
    const envEx = readDeployFile("env.production.example");
    expect(envEx).toContain("DATA_SOURCE=db");
    expect(envEx).toContain("SUPABASE_DB_SCHEMA=cic_netzero");
    expect(envEx).toContain("SUPABASE_AUTH_URL=http://127.0.0.1:9997");
    expect(envEx).toContain("SUPABASE_STORAGE_BUCKET=cic-netzero-public");
    expect(envEx).toContain("SUPABASE_PRIVATE_DOCS_BUCKET=cic-netzero-private-docs");

    const readme = readDeployFile("README.md");
    expect(readme).toContain("Supabase Cloud");
    expect(readme).toContain("171.244.61.130");
    expect(readme).toContain("Rollback");
  });
});
