/** The app's real version and build, read from the app config (app.json), e.g. "1.2.4 (177)". */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function appVersionLabel(): string {
  const config = Constants.expoConfig;
  const version = config?.version ?? '';
  const build = Platform.OS === 'ios' ? config?.ios?.buildNumber : Platform.OS === 'android' ? String(config?.android?.versionCode ?? '') : '';
  return build ? `${version} (${build})` : version;
}
