// Run once: node seed-sellers.js
// Requires: npm install @supabase/supabase-js
// Fill in the values below before running. SERVICE_ROLE_KEY is secret — never ship it in an app.

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
const SERVICE_ROLE_KEY = "YOUR-SERVICE-ROLE-KEY";

const SELLERS = [
  { name: "Azizxon", password: "azizxon123" },
  { name: "Doniyorjon", password: "doniyorjon123" },
  { name: "Jahongir", password: "jahongir123" },
  { name: "Javohirbek", password: "javohirbek123" },
  { name: "Hamidjon", password: "hamidjon123" },
  { name: "Jamshidbek", password: "jamshidbek123" },
  { name: "Xislatbek", password: "xislatbek123" },
  { name: "Mubashirxon", password: "mubashirxon123" },
  { name: "Jahongiroldi", password: "jahongiroldi123" },
];

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function main() {
  for (const s of SELLERS) {
    const email = `${s.name.toLowerCase()}@marba.internal`;
    const { data, error } = await supabase.auth.admin.createUser({
      email, password: s.password, email_confirm: true,
    });
    if (error) { console.error(s.name, "auth error:", error.message); continue; }

    const { error: dbError } = await supabase.from("sellers").insert({
      name: s.name, auth_user_id: data.user.id,
    });
    if (dbError) console.error(s.name, "db error:", dbError.message);
    else console.log(s.name, "created ->", email);
  }
}

main();
