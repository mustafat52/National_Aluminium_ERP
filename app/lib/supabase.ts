import {createClient} from "@supabase/supabase-js";
const u=process.env.NEXT_PUBLIC_SUPABASE_URL,k=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// null when keys are missing: the app then runs in local demo mode (browser storage)
export const sb=u&&k?createClient(u,k):null;
