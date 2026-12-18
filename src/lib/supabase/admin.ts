import "server-only";
import { createClient } from "@supabase/supabase-js";
// Service-role client: bypasses RLS. Use only in trusted server code such as the worker.
export const supabaseAdmin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
