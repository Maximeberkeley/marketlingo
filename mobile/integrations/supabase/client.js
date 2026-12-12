import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import { AppState, Platform } from "react-native";
import { API_VERSION } from "../../lib/lovable-api-version";
function isNewSupabaseApiKey(value) {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}
function appVersion() {
  const version = Constants.expoConfig?.version ?? "0.0.0";
  let build;
  if (Platform.OS === "ios") {
    build = Constants.platform?.ios?.buildNumber ?? Constants.expoConfig?.ios?.buildNumber;
  } else if (Platform.OS === "android") {
    build = Constants.platform?.android?.versionCode ?? Constants.expoConfig?.android?.versionCode;
  }
  return build == null ? version : `${version}+${build}`;
}
function acceptsVersionHeaders(input) {
  if (Platform.OS !== "web") return true;
  const url = typeof input === "string" ? input : "url" in input ? input.url : input.href;
  return !url.includes("/functions/v1/");
}
function headerSafe(value) {
  return /^[\x20-\x7e]+$/.test(value) ? value : "";
}
function createSupabaseFetch(supabaseKey) {
  const version = headerSafe(appVersion());
  const apiVersion = headerSafe(API_VERSION);
  const buildKind = process.env.EXPO_PUBLIC_LOVABLE_BUILD_KIND;
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : void 0
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (isNewSupabaseApiKey(supabaseKey) && headers.get("Authorization") === `Bearer ${supabaseKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", supabaseKey);
    if (acceptsVersionHeaders(input)) {
      if (version && !headers.has("App-Version")) headers.set("App-Version", version);
      if (!headers.has("App-Platform")) headers.set("App-Platform", Platform.OS);
      if (buildKind && !headers.has("App-Env")) headers.set("App-Env", buildKind);
      if (apiVersion && !headers.has("API-Version")) headers.set("API-Version", apiVersion);
    }
    return fetch(input, { ...init, headers });
  };
}
function createSupabaseClient() {
  const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const SUPABASE_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    const missing = [
      ...!SUPABASE_URL ? ["EXPO_PUBLIC_SUPABASE_URL"] : [],
      ...!SUPABASE_PUBLISHABLE_KEY ? ["EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] : []
    ];
    const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Connect Supabase in Lovable Cloud.`;
    console.error(`[Supabase] ${message}`);
    throw new Error(message);
  }
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_PUBLISHABLE_KEY)
    },
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  });
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      client.auth.startAutoRefresh();
    } else {
      client.auth.stopAutoRefresh();
    }
  });
  return client;
}
let _supabase;
const supabase = new Proxy({}, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  }
});
export {
  supabase
};
