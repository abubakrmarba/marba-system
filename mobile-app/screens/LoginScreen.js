import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Linking, ActivityIndicator } from "react-native";
import { FUNCTIONS_URL, SUPABASE_ANON_KEY, TELEGRAM_BOT_USERNAME } from "../supabaseClient";

const ORANGE = "#E9642B";

export default function LoginScreen({ onLogin }) {
  const [step, setStep] = useState("id"); // id -> code
  const [customerId, setCustomerId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [needsTelegram, setNeedsTelegram] = useState(false);
  const [busy, setBusy] = useState(false);

  async function callFn(name, body) {
    const res = await fetch(`${FUNCTIONS_URL}/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify(body),
    });
    return res.json();
  }

  async function requestOtp() {
    if (!/^\d{8}$/.test(customerId)) { setError("ID 8 xonali bo'lishi kerak"); return; }
    setError(""); setNeedsTelegram(false); setBusy(true);
    const r = await callFn("request-otp", { customerId });
    setBusy(false);
    if (!r.ok) {
      if (r.error === "telegram_not_linked") {
        setNeedsTelegram(true);
        setError("Avval Telegram botni ishga tushiring, keyin qayta urinib ko'ring.");
      } else setError(r.error || "Xatolik yuz berdi");
      return;
    }
    setStep("code");
  }

  async function verifyOtp() {
    if (code.length < 4) { setError("Kodni to'liq kiriting"); return; }
    setError(""); setBusy(true);
    const r = await callFn("verify-otp", { customerId, code });
    setBusy(false);
    if (!r.ok) { setError(r.error || "Kod noto'g'ri"); return; }
    onLogin(r.token);
  }

  function openBot() {
    Linking.openURL(`https://t.me/${TELEGRAM_BOT_USERNAME}?start=${customerId || ""}`);
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.logoRow}>
        <View style={styles.logoMar}><Text style={styles.logoMarText}>MAR</Text></View>
        <View style={styles.logoBa}><Text style={styles.logoBaText}>BA</Text></View>
      </View>
      <Text style={styles.sub}>AUTO PARTS</Text>

      {step === "id" ? (
        <View style={styles.card}>
          <Text style={styles.label}>Mijoz ID</Text>
          <TextInput
            style={styles.input}
            placeholder="00000001"
            keyboardType="number-pad"
            maxLength={8}
            value={customerId}
            onChangeText={(t) => setCustomerId(t.replace(/\D/g, ""))}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {needsTelegram && (
            <TouchableOpacity style={styles.secondaryBtn} onPress={openBot}>
              <Text style={styles.secondaryBtnText}>Telegram botni ochish</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.btn} onPress={requestOtp} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Kod olish</Text>}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>Telegramga yuborilgan kod</Text>
          <TextInput style={styles.input} placeholder="123456" keyboardType="number-pad" maxLength={6} value={code} onChangeText={setCode} />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <TouchableOpacity style={styles.btn} onPress={verifyOtp} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Tasdiqlash</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setStep("id"); setCode(""); setError(""); }}>
            <Text style={styles.link}>ID ni o'zgartirish</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#141412", alignItems: "center", justifyContent: "center", padding: 24 },
  logoRow: { flexDirection: "row", marginTop: 8 },
  logoMar: { backgroundColor: "#fff", borderWidth: 2, borderColor: "#111", paddingHorizontal: 10, paddingVertical: 4 },
  logoMarText: { fontWeight: "900", fontStyle: "italic", fontSize: 20, color: "#111" },
  logoBa: { backgroundColor: ORANGE, paddingHorizontal: 10, paddingVertical: 4, marginLeft: -2 },
  logoBaText: { fontWeight: "900", fontStyle: "italic", fontSize: 20, color: "#fff" },
  sub: { color: "#fff", letterSpacing: 3, fontSize: 11, fontWeight: "700", marginTop: 6, marginBottom: 30 },
  card: { width: "100%", backgroundColor: "#1c1c1a", borderRadius: 14, padding: 20, borderWidth: 1, borderColor: "#2c2c29" },
  label: { color: "#c9c7bd", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  input: { backgroundColor: "#2a2a27", borderWidth: 1.5, borderColor: "#3a3a36", borderRadius: 8, padding: 12, color: "#fff", fontSize: 16, marginBottom: 12 },
  error: { color: "#f0837f", fontSize: 13, marginBottom: 10 },
  btn: { backgroundColor: ORANGE, borderRadius: 8, padding: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  secondaryBtn: { borderWidth: 1.5, borderColor: "#3a3a36", borderRadius: 8, padding: 12, alignItems: "center", marginBottom: 12 },
  secondaryBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  link: { color: ORANGE, textAlign: "center", marginTop: 14, fontWeight: "600" },
});
