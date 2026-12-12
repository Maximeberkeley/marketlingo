import Constants from "expo-constants";
import { Platform } from "react-native";
function appVersionLabel() {
  const config = Constants.expoConfig;
  const version = Constants.nativeAppVersion || config?.version || "";
  const configBuild = Platform.OS === "ios" ? config?.ios?.buildNumber : Platform.OS === "android" ? String(config?.android?.versionCode ?? "") : "";
  const build = Constants.nativeBuildVersion || configBuild || "";
  return build ? `${version} (${build})` : version;
}
export {
  appVersionLabel
};
