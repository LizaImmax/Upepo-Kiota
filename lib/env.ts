export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** True once the Supabase project is connected. Until then the public pages
 *  still work, and sign-in, applications and dashboards explain what's missing. */
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const TEAM_EMAIL = process.env.KIOTA_TEAM_EMAIL || "upepoecosystem@gmail.com";
