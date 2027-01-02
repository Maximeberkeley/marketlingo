import * as Crypto from "expo-crypto";
import { AppState, Platform } from "react-native";
const platformOS = () => Platform.OS;
const newInstallId = () => Crypto.randomUUID();
function onAppLeaves(callback) {
  AppState.addEventListener("change", (state) => {
    if (state === "background" || state === "inactive") callback();
  });
}
export {
  newInstallId,
  onAppLeaves,
  platformOS
};
