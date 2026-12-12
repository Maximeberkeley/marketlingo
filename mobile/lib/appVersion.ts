/**
 * The installed app's version and build, e.g. "1.2.4 (177)". Read from the native binary first:
 * after an over-the-air update the app config (Constants.expoConfig) comes from the update and can
 * name a build this phone does not have. The config is the fallback (web, tests).
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function appVersionLabel(): string {
  const config = Constants.expoConfig;
  const version = Constants.nativeAppVersion || config?.version || '';
  const configBuild = Platform.OS === 'ios' ? config?.ios?.buildNumber : Platform.OS === 'android' ? String(config?.android?.versionCode ?? '') : '';
  const build = Constants.nativeBuildVersion || configBuild || '';
  return build ? `${version} (${build})` : version;
}
