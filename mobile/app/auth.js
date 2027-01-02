import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import { useLocalSearchParams } from "expo-router";
import { COLORS } from "../lib/constants";
import { useAuth } from "../hooks/useAuth";
import { storage } from "../lib/storage";
import { LeoCharacter } from "../components/mascot/LeoCharacter";
import { LeoAnimated } from "../components/mascot/LeoAnimated";
import { normalizeDisplayName } from "../lib/displayName";
import { applyPendingInvite } from "../lib/invites";
import { trackFunnel } from "../lib/funnel";
function AuthLeo() {
  const [greeted, setGreeted] = useState(false);
  return /* @__PURE__ */ React.createElement(LeoAnimated, { size: 160, clip: greeted ? "leo-idle-loop" : "leo-greet", fallback: "idle", onEnd: () => setGreeted(true) });
}
function AuthScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const { signInWithEmail, signUpWithEmail } = useAuth();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupStep, setSignupStep] = useState("name");
  const [displayName, setDisplayName] = useState("");
  useEffect(() => {
    if (params.mode === "signup") {
      setMode("signup");
      trackFunnel("signup_opened", "auth");
    }
    void storage.getDisplayName().then((name) => {
      if (name) {
        setDisplayName(name);
        setSignupStep("credentials");
      }
    });
  }, [params.mode]);
  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      const result = mode === "login" ? await signInWithEmail(email.trim(), password) : await signUpWithEmail(email.trim(), password, normalizeDisplayName(displayName));
      if (!result.success) {
        Alert.alert("Error", result.error || "Something went wrong.");
      } else if (mode === "signup" && result.message) {
        trackFunnel("account_created", "auth", { confirm_email: true });
        Alert.alert("Check your email", result.message);
      } else if (mode === "signup") {
        trackFunnel("account_created", "auth", { confirm_email: false });
        await storage.setDisplayName(normalizeDisplayName(displayName));
        void applyPendingInvite().catch(() => {
        });
        router.replace({ pathname: "/onboarding/familiarity", params: { resume: "1" } });
      } else {
        trackFunnel("signed_in", "auth");
        void applyPendingInvite().catch(() => {
        });
        router.replace("/");
      }
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };
  return /* @__PURE__ */ React.createElement(
    KeyboardAvoidingView,
    {
      style: styles.container,
      behavior: Platform.OS === "ios" ? "padding" : "height"
    },
    /* @__PURE__ */ React.createElement(
      ScrollView,
      {
        contentContainerStyle: [
          styles.scrollContent,
          { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40 }
        ],
        keyboardShouldPersistTaps: "handled",
        showsVerticalScrollIndicator: false
      },
      /* @__PURE__ */ React.createElement(
        TouchableOpacity,
        {
          style: [styles.back, { top: insets.top + 8 }],
          onPress: () => router.canGoBack() ? router.back() : router.replace("/onboarding"),
          hitSlop: 12,
          accessibilityRole: "button",
          accessibilityLabel: "Back"
        },
        /* @__PURE__ */ React.createElement(Feather, { name: "arrow-left", size: 24, color: COLORS.textMuted })
      ),
      /* @__PURE__ */ React.createElement(View, { style: styles.leoSection }, mode === "signup" && signupStep === "name" ? /* @__PURE__ */ React.createElement(LeoCharacter, { size: "lg", animation: "thinking", still: true }) : /* @__PURE__ */ React.createElement(AuthLeo, null), /* @__PURE__ */ React.createElement(Text, { style: styles.appName }, "MarketLingo"), /* @__PURE__ */ React.createElement(Text, { style: styles.tagline }, "Master any industry in 6 months")),
      /* @__PURE__ */ React.createElement(View, { style: styles.form }, /* @__PURE__ */ React.createElement(Text, { style: styles.formTitle }, mode === "login" ? "Welcome back" : signupStep === "name" ? "What should we call you?" : "Create account"), mode === "signup" && signupStep === "name" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Text, { style: styles.nameSubtitle }, "Choose a display name or nickname for your journey."), /* @__PURE__ */ React.createElement(View, { style: styles.inputGroup }, /* @__PURE__ */ React.createElement(
        TextInput,
        {
          style: styles.input,
          placeholder: "Enter your name...",
          placeholderTextColor: COLORS.textMuted,
          value: displayName,
          onChangeText: (value) => setDisplayName(value.slice(0, 40)),
          autoFocus: true,
          autoCapitalize: "words",
          autoCorrect: false,
          maxLength: 40,
          returnKeyType: "next",
          onSubmitEditing: () => {
            if (displayName.trim()) {
              void storage.setDisplayName(normalizeDisplayName(displayName));
              setSignupStep("credentials");
            }
          }
        }
      )), /* @__PURE__ */ React.createElement(
        TouchableOpacity,
        {
          style: [styles.submitButton, !displayName.trim() && styles.disabledButton],
          disabled: !displayName.trim(),
          onPress: () => {
            void storage.setDisplayName(normalizeDisplayName(displayName));
            setSignupStep("credentials");
          }
        },
        /* @__PURE__ */ React.createElement(Text, { style: styles.submitButtonText }, "Continue")
      )) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(View, { style: styles.inputGroup }, /* @__PURE__ */ React.createElement(Text, { style: styles.inputLabel }, "Email"), /* @__PURE__ */ React.createElement(
        TextInput,
        {
          style: styles.input,
          placeholder: "you@example.com",
          placeholderTextColor: COLORS.textMuted,
          value: email,
          onChangeText: setEmail,
          keyboardType: "email-address",
          autoCapitalize: "none",
          autoCorrect: false
        }
      )), /* @__PURE__ */ React.createElement(View, { style: styles.inputGroup }, /* @__PURE__ */ React.createElement(Text, { style: styles.inputLabel }, "Password"), /* @__PURE__ */ React.createElement(
        TextInput,
        {
          style: styles.input,
          placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022",
          placeholderTextColor: COLORS.textMuted,
          value: password,
          onChangeText: setPassword,
          secureTextEntry: true
        }
      )), /* @__PURE__ */ React.createElement(
        TouchableOpacity,
        {
          style: [styles.submitButton, loading && { opacity: 0.7 }],
          onPress: handleSubmit,
          disabled: loading
        },
        loading ? /* @__PURE__ */ React.createElement(ActivityIndicator, { color: "#FFFFFF" }) : /* @__PURE__ */ React.createElement(Text, { style: styles.submitButtonText }, mode === "login" ? "Sign In" : "Sign Up")
      ), mode === "signup" && /* @__PURE__ */ React.createElement(TouchableOpacity, { style: styles.backToName, onPress: () => setSignupStep("name") }, /* @__PURE__ */ React.createElement(Text, { style: styles.backToNameText }, "Change display name"))), /* @__PURE__ */ React.createElement(
        TouchableOpacity,
        {
          style: styles.switchMode,
          onPress: () => {
            const next = mode === "login" ? "signup" : "login";
            setMode(next);
            if (next === "signup") setSignupStep(displayName ? "credentials" : "name");
          }
        },
        /* @__PURE__ */ React.createElement(Text, { style: styles.switchText }, mode === "login" ? "Don't have an account? " : "Already have an account? ", /* @__PURE__ */ React.createElement(Text, { style: styles.switchLink }, mode === "login" ? "Sign Up" : "Sign In"))
      ))
    )
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg0 },
  scrollContent: { paddingHorizontal: 24, flexGrow: 1 },
  back: { position: "absolute", left: 20, zIndex: 2 },
  leoSection: { alignItems: "center", marginBottom: 32 },
  leoImage: { width: 160, height: 160 },
  appName: { fontSize: 28, fontWeight: "700", color: COLORS.textPrimary, marginTop: 8 },
  tagline: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  form: { flex: 1 },
  formTitle: { fontSize: 22, fontWeight: "700", color: COLORS.textPrimary, marginBottom: 24 },
  nameSubtitle: { fontSize: 15, lineHeight: 22, color: COLORS.textSecondary, marginTop: -14, marginBottom: 24 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: "500", color: COLORS.textSecondary, marginBottom: 6 },
  input: {
    height: 50,
    backgroundColor: COLORS.bg2,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border
  },
  submitButton: {
    backgroundColor: COLORS.accentFill,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8
  },
  submitButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
  disabledButton: { opacity: 0.4 },
  backToName: { alignItems: "center", marginTop: 12 },
  backToNameText: { color: COLORS.accent, fontSize: 13, fontWeight: "600" },
  helperText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 16
  },
  switchMode: { alignItems: "center", marginTop: 20 },
  switchText: { fontSize: 14, color: COLORS.textMuted },
  switchLink: { color: COLORS.accent, fontWeight: "600" },
  demoBtn: {
    backgroundColor: "rgba(139, 92, 246, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.3)",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 24
  },
  demoBtnText: { fontSize: 15, fontWeight: "600", color: COLORS.accent }
});
export {
  AuthScreen as default
};
