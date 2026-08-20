// Deploy: supabase functions deploy verify-otp --no-verify-jwt
// Body: { "customerId": "00000001", "code": "123456" }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

function cors(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return cors({});
  const { customerId, code } = await req.json().catch(() => ({}));
  if (!customerId || !code) return cors({ ok: false, error: "Ma'lumot yetarli emas" }, 400);

  const { data: otp } = await supabase
    .from("otp_codes")
    .select("*")
    .eq("customer_id", customerId)
    .eq("code", code)
    .eq("used", false)
    .gte("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otp) return cors({ ok: false, error: "Kod noto'g'ri yoki muddati o'tgan" }, 400);

  await supabase.from("otp_codes").update({ used: true }).eq("id", otp.id);

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: session } = await supabase
    .from("customer_sessions")
    .insert({ customer_id: customerId, expires_at: expiresAt })
    .select("token")
    .single();

  return cors({ ok: true, token: session!.token, customerId });
});
