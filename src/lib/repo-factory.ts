import "server-only";
import { dbAdminUserRepo } from "@/features/admin-users/db.repo";
import { mockAdminUserRepo } from "@/features/admin-users/mock.repo";
import type { AdminUserRepository } from "@/features/admin-users/repository";
import { dbArticleRepo } from "@/features/articles/db.repo";
import { mockArticleRepo } from "@/features/articles/mock.repo";
import type { ArticleRepository } from "@/features/articles/repository";
import { dbCmsRepo } from "@/features/cms/db.repo";
import { mockCmsRepo } from "@/features/cms/mock.repo";
import type { CmsRepository } from "@/features/cms/repository";
import { dbCompanyRepo } from "@/features/companies/db.repo";
import { mockCompanyRepo } from "@/features/companies/mock.repo";
import type { CompanyRepository } from "@/features/companies/repository";
import { dbCustomerRepo } from "@/features/customers/db.repo";
import { mockCustomerRepo } from "@/features/customers/mock.repo";
import type { CustomerRepository } from "@/features/customers/repository";
import { dbEmissionRepo } from "@/features/emissions/db.repo";
import { mockEmissionRepo } from "@/features/emissions/mock.repo";
import type { EmissionRepository } from "@/features/emissions/repository";
import { dbMasterDataRepo } from "@/features/master-data/db.repo";
import { mockMasterDataRepo } from "@/features/master-data/mock.repo";
import type { MasterDataRepository } from "@/features/master-data/repository";
import { env } from "@/lib/env";

export type DataSourceMode = "mock" | "db";

/**
 * Điểm DUY NHẤT quyết định nguồn dữ liệu (`mock` JSON hay `db` Supabase) cho toàn bộ hệ thống.
 * Hỗ trợ ghi đè theo từng entity (ví dụ `DATA_SOURCE_SCOPES=db`, `DATA_SOURCE_ARTICLES=db`).
 */
export function resolveDataSource(
  entityKey?: string,
  sourceEnv: Record<string, string | undefined> = process.env,
): DataSourceMode {
  if (entityKey) {
    const normalized = entityKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
    const override = sourceEnv[`DATA_SOURCE_${normalized}`];
    if (override === "db" || override === "mock") {
      return override;
    }
  }
  return env.DATA_SOURCE;
}

export function getMasterDataRepo(): MasterDataRepository {
  return resolveDataSource("MASTER_DATA") === "db"
    ? dbMasterDataRepo
    : mockMasterDataRepo;
}

export function getCompanyRepo(): CompanyRepository {
  return resolveDataSource("COMPANIES") === "db" ? dbCompanyRepo : mockCompanyRepo;
}

export function getCustomerRepo(): CustomerRepository {
  return resolveDataSource("CUSTOMERS") === "db"
    ? dbCustomerRepo
    : mockCustomerRepo;
}

export function getEmissionRepo(): EmissionRepository {
  return resolveDataSource("EMISSIONS") === "db"
    ? dbEmissionRepo
    : mockEmissionRepo;
}

export function getArticleRepo(): ArticleRepository {
  return resolveDataSource("ARTICLES") === "db" ? dbArticleRepo : mockArticleRepo;
}

export function getAdminUserRepo(): AdminUserRepository {
  return resolveDataSource("ADMIN_USERS") === "db"
    ? dbAdminUserRepo
    : mockAdminUserRepo;
}

export function getCmsRepo(): CmsRepository {
  return resolveDataSource("CMS") === "db" ? dbCmsRepo : mockCmsRepo;
}
