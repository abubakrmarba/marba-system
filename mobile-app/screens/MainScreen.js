import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, ActivityIndicator, Linking } from "react-native";
import { supabase, FUNCTIONS_URL, SUPABASE_ANON_KEY } from "../supabaseClient";

const ORANGE = "#E9642B";

function fmt(n) { return (Number(n) || 0).toLocaleString("uz-UZ") + " so'm"; }
function formatDate(iso) {
  try { return new Date(iso).toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  catch (e) { return iso; }
}

export default function MainScreen({ token, onLogout }) {
  const [tab, setTab] = useState("home");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`${FUNCTIONS_URL}/customer-data`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ token }),
    });
    const json = await res.json();
    if (!json.ok) { onLogout(); return; }
    setData(json);
    const { data: prods } = await supabase.from("products").select("*").order("name");
    setProducts(prods || []);
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (loading || !data) {
    return <View style={styles.center}><ActivityIndicator color={ORANGE} size="large" /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#F3F2EC" }}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>MARBA AUTO PARTS</Text>
        <TouchableOpacity onPress={onLogout}><Text style={styles.logout}>Chiqish</Text></TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {tab === "home" && <HomeTab customer={data.customer} salesCount={data.sales.length} />}
        {tab === "history" && <HistoryTab sales={data.sales} />}
        {tab === "catalog" && <CatalogTab products={products} />}
        {tab === "contact" && <ContactTab />}
      </ScrollView>

      <View style={styles.tabBar}>
        <TabButton label="Bosh sahifa" active={tab === "home"} onPress={() => setTab("home")} />
        <TabButton label="Tarix" active={tab === "history"} onPress={() => setTab("history")} />
        <TabButton label="Katalog" active={tab === "catalog"} onPress={() => setTab("catalog")} />
        <TabButton label="Bog'lanish" active={tab === "contact"} onPress={() => setTab("contact")} />
      </View>
    </View>
  );
}

function TabButton({ label, active, onPress }) {
  return (
    <TouchableOpacity style={styles.tabBtn} onPress={onPress}>
      <Text style={[styles.tabBtnText, active && { color: ORANGE }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function HomeTab({ customer, salesCount }) {
  return (
    <View style={{ padding: 18 }}>
      <View style={styles.card}>
        <Text style={styles.muted}>MIJOZ ID</Text>
        <Text style={styles.mono}>{customer.id}</Text>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.muted}>{customer.viloyat}{customer.manzil ? `, ${customer.manzil}` : ""}</Text>
      </View>
      <View style={styles.rowCards}>
        <View style={[styles.metricCard, { marginRight: 8 }]}>
          <Text style={styles.metricLabel}>JORIY QARZ</Text>
          <Text style={[styles.metricValue, { color: customer.debt > 0 ? "#a1281f" : "#2c7a4b" }]}>{fmt(customer.debt)}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>JAMI XARIDLAR</Text>
          <Text style={styles.metricValue}>{salesCount}</Text>
        </View>
      </View>
    </View>
  );
}

function HistoryTab({ sales }) {
  if (sales.length === 0) return <Text style={styles.empty}>Hali xarid tarixi yo'q.</Text>;
  return (
    <View style={{ padding: 18 }}>
      {sales.map((s) => (
        <View key={s.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.muted}>{formatDate(s.created_at)}</Text>
            <Text style={styles.muted}>{s.seller_name}</Text>
          </View>
          <Text style={{ marginTop: 6, fontSize: 13.5 }}>{s.sale_items.map((it) => `${it.product_name} x${it.qty}`).join(", ")}</Text>
          <View style={[styles.rowBetween, { marginTop: 8 }]}>
            <Text style={{ fontWeight: "700" }}>Jami: {fmt(s.total)}</Text>
            <Text style={{ color: s.paid < s.total ? "#a1281f" : "#2c7a4b" }}>To'landi: {fmt(s.paid)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function CatalogTab({ products }) {
  if (products.length === 0) return <Text style={styles.empty}>Katalog bo'sh.</Text>;
  return (
    <View style={{ padding: 18 }}>
      {products.map((p) => (
        <View key={p.id} style={[styles.card, styles.rowBetween]}>
          <View>
            <Text style={{ fontWeight: "700", fontSize: 14 }}>{p.name}</Text>
            <Text style={styles.muted}>{p.category || "—"}</Text>
          </View>
          <Text style={{ fontWeight: "700" }}>{fmt(p.price)}</Text>
        </View>
      ))}
    </View>
  );
}

function ContactTab() {
  return (
    <View style={{ padding: 18 }}>
      <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL("https://instagram.com/marba_autoparts")}>
        <Text style={styles.contactText}>Instagram: @marba_autoparts</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL("https://t.me/marba_autoparts")}>
        <Text style={styles.contactText}>Telegram: @marba_autoparts</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { backgroundColor: "#161615", paddingTop: 50, paddingBottom: 14, paddingHorizontal: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { color: "#fff", fontWeight: "900", fontStyle: "italic", fontSize: 15, letterSpacing: 0.5 },
  logout: { color: "#c9c7bd", fontSize: 13, fontWeight: "600" },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#e7e5db", marginBottom: 12 },
  muted: { color: "#8a887e", fontSize: 12, fontWeight: "700" },
  mono: { fontFamily: "monospace", fontSize: 14, marginTop: 2 },
  name: { fontSize: 18, fontWeight: "700", marginVertical: 4 },
  rowCards: { flexDirection: "row" },
  metricCard: { flex: 1, backgroundColor: "#fff", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "#e7e5db" },
  metricLabel: { color: "#8a887e", fontSize: 11, fontWeight: "700", marginBottom: 4 },
  metricValue: { fontSize: 17, fontWeight: "700" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  empty: { textAlign: "center", color: "#8a887e", marginTop: 40 },
  tabBar: { flexDirection: "row", borderTopWidth: 1, borderTopColor: "#e7e5db", backgroundColor: "#fff", paddingBottom: 20, paddingTop: 8 },
  tabBtn: { flex: 1, alignItems: "center" },
  tabBtnText: { fontSize: 12, fontWeight: "700", color: "#8a887e" },
  contactRow: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#e7e5db", marginBottom: 12 },
  contactText: { fontSize: 14, fontWeight: "600" },
});
