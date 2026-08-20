// Deploy: supabase functions deploy telegram-webhook --no-verify-jwt
// Then set the Telegram webhook to this function's URL (see README).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN")!;

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function sendMessage(chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

Deno.serve(async (req) => {
  const update = await req.json().catch(() => null);
  const msg = update?.message;
  if (!msg) return new Response("ok");

  const chatId = msg.chat?.id;
  const text: string = msg.text || "";

  if (text.startsWith("/start")) {
    const parts = text.trim().split(/\s+/);
    const customerId = parts[1];

    if (!customerId || !/^\d{8}$/.test(customerId)) {
      await sendMessage(
        chatId,
        "Salom! MARBA AUTO PARTS ilovasiga kirish uchun mobil ilovada 'Telegram orqali kirish' tugmasini bosing — u sizni to'g'ri havola bilan shu botga yo'naltiradi."
      );
      return new Response("ok");
    }

    const { data: customer, error } = await supabase
      .from("customers")
      .select("id, name")
      .eq("id", customerId)
      .maybeSingle();

    if (error || !customer) {
      await sendMessage(chatId, `ID ${customerId} topilmadi. ID ni sotuvchidan tekshirib qaytadan urinib ko'ring.`);
      return new Response("ok");
    }

    await supabase.from("customers").update({ telegram_chat_id: chatId }).eq("id", customerId);
    await sendMessage(chatId, `Xush kelibsiz, ${customer.name}! Endi mobil ilovaga qaytib, ID (${customerId}) orqali kirishingiz mumkin — kod shu yerga yuboriladi.`);
  }

  return new Response("ok");
});
