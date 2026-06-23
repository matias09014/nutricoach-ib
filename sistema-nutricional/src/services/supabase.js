import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://dogxhhbvjdfsgfgkvwii.supabase.co";
const supabaseKey = "sb_publishable_7dBBHTYz_6mz0AA6evqr9A_PU2nMENK";

export const supabase = createClient(supabaseUrl, supabaseKey);