import React, { useEffect, useState } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import LoginScreen from "./screens/LoginScreen";
import MainScreen from "./screens/MainScreen";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    SecureStore.getItemAsync("marba_token").then((t) => {
      setToken(t);
      setLoading(false);
    });
  }, []);

  async function handleLogin(newToken) {
    await SecureStore.setItemAsync("marba_token", newToken);
    setToken(newToken);
  }
  async function handleLogout() {
    await SecureStore.deleteItemAsync("marba_token");
    setToken(null);
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#E9642B" size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <StatusBar style="dark" />
      {token ? <MainScreen token={token} onLogout={handleLogout} /> : <LoginScreen onLogin={handleLogin} />}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
});
