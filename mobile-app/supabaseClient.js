import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";

// Fill these in from Supabase project settings -> API
export const SUPABASE_URL = "https://gbtqoqcvcgxueienqusn.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_XdmBMicSzJZoXzBbxUnjQw_Bd5DX1wD";

// Fill in your bot's @username (used to build the deep link)
export const TELEGRAM_BOT_USERNAME = "marbaautopartsbot";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;