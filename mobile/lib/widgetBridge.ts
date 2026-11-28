/**
 * Writes the widget snapshot to the App Group and asks iOS to redraw the widgets.
 *
 * iOS only, and only in store builds that contain the widget extension: on
 * Android, on the web and in older binaries every call is a quiet no-op, so
 * nothing here can block launch or a lesson.
 */
import { Platform } from 'react-native';
import { WIDGET_APP_GROUP, WIDGET_SNAPSHOT_KEY, buildWidgetSnapshot } from './widgetSnapshot';
import type { WidgetSnapshot } from './widgetSnapshot';

interface NativeBridge {
  set: (key: string, value: string) => void;
  reload: () => void;
}

let bridge: NativeBridge | null | undefined;
let lastWritten: string | null = null;

function nativeBridge(): NativeBridge | null {
  if (bridge !== undefined) return bridge;
  bridge = null;
  if (Platform.OS !== 'ios') return bridge;
  try {
    // Required lazily: the package reads a native global that exists only on device.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { ExtensionStorage } = require('@bacons/apple-targets');
    const storage = new ExtensionStorage(WIDGET_APP_GROUP);
    bridge = {
      set: (key, value) => storage.set(key, value),
      reload: () => ExtensionStorage.reloadWidget(),
    };
  } catch {
    bridge = null;
  }
  return bridge;
}

/** Returns true when a new snapshot was written (identical snapshots are skipped). */
export function writeWidgetSnapshot(snapshot: WidgetSnapshot): boolean {
  const target = nativeBridge();
  if (!target) return false;
  const json = JSON.stringify(snapshot);
  if (json === lastWritten) return false;
  try {
    target.set(WIDGET_SNAPSHOT_KEY, json);
    target.reload();
    lastWritten = json;
    return true;
  } catch {
    return false;
  }
}

/** On sign-out: the widgets go back to "Open MarketLingo" and show nobody's progress. */
export function clearWidgetSnapshot(day: string): boolean {
  return writeWidgetSnapshot(buildWidgetSnapshot({ day, userId: null }));
}
