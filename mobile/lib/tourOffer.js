import AsyncStorage from "@react-native-async-storage/async-storage";
const KEY = "@marketlingo/tour_offer_pending";
async function setTourOfferPending() {
  try {
    await AsyncStorage.setItem(KEY, "1");
  } catch {
  }
}
async function isTourOfferPending() {
  try {
    return await AsyncStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
async function clearTourOffer() {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
  }
}
export {
  clearTourOffer,
  isTourOfferPending,
  setTourOfferPending
};
