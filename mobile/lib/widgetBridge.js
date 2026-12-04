import { Platform } from "react-native";
import { WIDGET_APP_GROUP, WIDGET_SNAPSHOT_KEY, buildWidgetSnapshot } from "./widgetSnapshot";
let bridge;
let lastWritten = null;
function nativeBridge() {
  if (bridge !== void 0) return bridge;
  bridge = null;
  if (Platform.OS !== "ios") return bridge;
  try {
    const { ExtensionStorage } = require("@bacons/apple-targets");
    const storage = new ExtensionStorage(WIDGET_APP_GROUP);
    bridge = {
      set: (key, value) => storage.set(key, value),
      reload: () => ExtensionStorage.reloadWidget()
    };
  } catch {
    bridge = null;
  }
  return bridge;
}
function writeWidgetSnapshot(snapshot) {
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
function clearWidgetSnapshot(day) {
  return writeWidgetSnapshot(buildWidgetSnapshot({ day, userId: null }));
}
export {
  clearWidgetSnapshot,
  writeWidgetSnapshot
};
