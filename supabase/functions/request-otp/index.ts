// Deploy: supabase functions deploy request-otp --no-verify-jwt
// Body: { "customerId": "00000001" }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN")!;
const BOT_USERNAME = Deno.env.get("TELEGRAM_BOT_USERNAME")!; // e.g. "MarbaAutoBot"

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

function cors(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return cors({});
  const { customerId } = await req.json().catch(() => ({}));

  if (!customerId || !/^\d{8}$/.test(customerId)) {
    return cors({ ok: false, error: "ID 8 xonali bo'lishi kerak" }, 400);
  }

  const { data: customer } = await supabase
    .from("customers")
    .select("id, telegram_chat_id")
    .eq("id", customerId)
    .maybeSingle();

  if (!customer) return cors({ ok: false, error: "Bunday mijoz topilmadi" }, 404);

  if (!customer.telegram_chat_id) {
    return cors({
      ok: false,
      error: "telegram_not_linked",
      telegramLink: `https://t.me/${BOT_USERNAME}?start=${customerId}`,
    }, 400);
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  await supabase.from("otp_codes").insert({ customer_id: customerId, code, expires_at: expiresAt });

  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: customer.telegram_chat_id,
      text: `MARBA AUTO PARTS kirish kodi: ${code}\nKod 5 daqiqa amal qiladi.`,
    }),
  });

  return cors({ ok: true });
});
