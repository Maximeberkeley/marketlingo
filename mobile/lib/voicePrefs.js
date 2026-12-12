import AsyncStorage from "@react-native-async-storage/async-storage";
const MUTE_KEY = "@marketlingo/leo_voice_muted";
let cachedMuted = false;
let loaded = false;
async function loadLeoMuted() {
  if (loaded) return cachedMuted;
  try {
    cachedMuted = await AsyncStorage.getItem(MUTE_KEY) === "true";
  } catch {
    cachedMuted = false;
  }
  loaded = true;
  return cachedMuted;
}
function isLeoMutedSync() {
  return cachedMuted;
}
async function setLeoMuted(muted) {
  cachedMuted = muted;
  loaded = true;
  try {
    await AsyncStorage.setItem(MUTE_KEY, muted ? "true" : "false");
  } catch {
  }
}
export {
  isLeoMutedSync,
  loadLeoMuted,
  setLeoMuted
};
