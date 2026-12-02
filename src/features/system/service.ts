import "server-only";
import { siteConfig } from "@/config/site";
import { env } from "@/lib/env";
import { isSupabaseConfigured, SUPABASE_DB_SCHEMA } from "@/lib/supabase";

export interface SystemHealthSnapshot {
  status: "ok";
  service: "cic-netzero-web";
  phase: string;
  dataSource: "mock" | "db";
  dbSchema: string;
  supabaseConfigured: boolean;
  authMode: "isolated-gotrue" | "supabase-default";
  mailMode: "mock" | "smtp";
  oauthProviders: {
    google: boolean;
    facebook: boolean;
  };
  timestamp: string;
}

export function getSystemHealth(): SystemHealthSnapshot {
  return {
    status: "ok",
    service: "cic-netzero-web",
    phase: siteConfig.migration.currentPhase,
    dataSource: env.DATA_SOURCE,
    dbSchema: SUPABASE_DB_SCHEMA,
    supabaseConfigured: isSupabaseConfigured(),
    authMode: env.SUPABASE_AUTH_URL ? "isolated-gotrue" : "supabase-default",
    mailMode: env.MAIL_MODE,
    oauthProviders: {
      google: env.GOOGLE_OAUTH_ENABLED === "true",
      facebook: env.FACEBOOK_OAUTH_ENABLED === "true",
    },
    timestamp: new Date().toISOString(),
  };
}
