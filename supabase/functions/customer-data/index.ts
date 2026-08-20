// Deploy: supabase functions deploy customer-data --no-verify-jwt
// Body: { "token": "<session-token>" }
// Returns: { ok, customer: {...}, sales: [{...items}], payments: [...] }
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
  const { token } = await req.json().catch(() => ({}));
  if (!token) return cors({ ok: false, error: "Token yo'q" }, 401);

  const { data: session } = await supabase
    .from("customer_sessions")
    .select("customer_id, expires_at")
    .eq("token", token)
    .maybeSingle();

  if (!session || new Date(session.expires_at) < new Date()) {
    return cors({ ok: false, error: "Sessiya tugagan, qayta kiring" }, 401);
  }

  const customerId = session.customer_id;

  const [{ data: customer }, { data: sales }, { data: payments }] = await Promise.all([
    supabase.from("customers").select("*").eq("id", customerId).single(),
    supabase.from("sales").select("*, sale_items(*)").eq("customer_id", customerId).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("customer_id", customerId).order("created_at", { ascending: false }),
  ]);

  return cors({ ok: true, customer, sales, payments });
});
