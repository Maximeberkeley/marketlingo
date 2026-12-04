import Constants from "expo-constants";
import { Platform } from "react-native";
function appVersionLabel() {
  const config = Constants.expoConfig;
  const version = config?.version ?? "";
  const build = Platform.OS === "ios" ? config?.ios?.buildNumber : Platform.OS === "android" ? String(config?.android?.versionCode ?? "") : "";
  return build ? `${version} (${build})` : version;
}
export {
  appVersionLabel
};
