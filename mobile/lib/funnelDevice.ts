/**
 * The few phone APIs the first-open funnel needs, kept apart from lib/funnel so tests can stand in
 * for them without loading React Native.
 */
import * as Crypto from 'expo-crypto';
import { AppState, Platform } from 'react-native';

export const platformOS = (): string => Platform.OS;

export const newInstallId = (): string => Crypto.randomUUID();

/** Calls back when the app goes to the background, where a leaving newcomer's events must be sent. */
export function onAppLeaves(callback: () => void) {
  AppState.addEventListener('change', state => {
    if (state === 'background' || state === 'inactive') callback();
  });
}
