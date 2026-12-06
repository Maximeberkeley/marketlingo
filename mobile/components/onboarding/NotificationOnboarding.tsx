import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Image, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as ExpoNotifications from 'expo-notifications';
import { COLORS } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import { syncPushToken } from '../../lib/pushToken';
import { scheduleDailyFallbackReminders } from '../../lib/leoNudges';

interface NotificationOnboardingProps {
  visible: boolean;
  onComplete: (enabled: boolean) => void;
}

const BELL = require('../../assets/onboarding/bell.png');
const APP_ICON = require('../../assets/icon.png');

/**
 * One screen that asks for reminders: the app's bell, a preview of the reminder itself, one line and one
 * button that opens the system prompt. It replaced two earlier screens
 * that said the same thing twice.
 */
export function NotificationOnboarding({ visible, onComplete }: NotificationOnboardingProps) {
  const [isEnabling, setIsEnabling] = useState(false);
  const ring = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    rise.setValue(0);
    ring.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then(reduce => {
      if (cancelled) return;
      if (reduce) { rise.setValue(1); return; }
      // The preview slides in like a real banner, then the bell rings now and then.
      Animated.spring(rise, { toValue: 1, damping: 16, stiffness: 140, delay: 250, useNativeDriver: true }).start();
      const swing = (to: number) => Animated.timing(ring, { toValue: to, duration: 90, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
      loop = Animated.loop(Animated.sequence([
        Animated.delay(500), swing(1), swing(-1), swing(0.6), swing(-0.6), swing(0), Animated.delay(2200),
      ]));
      loop.start();
    });
    return () => { cancelled = true; loop?.stop(); };
  }, [visible, ring, rise]);

  const handleEnable = async () => {
    setIsEnabling(true);
    try {
      const { status } = await ExpoNotifications.requestPermissionsAsync();
      const granted = status === 'granted';
      if (granted) {
        // Register this device with the server right away, otherwise reminders have no address to reach.
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          await syncPushToken(data.user.id);
          await scheduleDailyFallbackReminders();
        }
      }
      onComplete(granted);
    } catch {
      onComplete(false);
    }
    setIsEnabling(false);
  };

  const rotate = ring.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => onComplete(false)}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Image source={BELL} style={styles.bell} resizeMode="contain" accessibilityIgnoresInvertColors />
          </Animated.View>

          <Animated.View
            style={[styles.preview, { opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }]}
            accessible
            accessibilityLabel="Example reminder: Today's lesson is ready. Five minutes keeps your streak alive."
          >
            <Image source={APP_ICON} style={styles.previewIcon} />
            <View style={styles.previewText}>
              <View style={styles.previewTop}>
                <Text style={styles.previewApp}>MarketLingo</Text>
                <Text style={styles.previewTime}>now</Text>
              </View>
              <Text style={styles.previewTitle}>Today’s lesson is ready</Text>
              <Text style={styles.previewBody} numberOfLines={2}>Five minutes keeps your streak alive.</Text>
            </View>
          </Animated.View>

          <Text style={styles.title}>Let Leo remind you</Text>
          <Text style={styles.body}>A nudge at your lesson time, and a heads-up before your streak runs out.</Text>

          <TouchableOpacity style={[styles.primary, isEnabling && styles.primaryBusy]} onPress={handleEnable} disabled={isEnabling} accessibilityRole="button">
            {isEnabling ? <ActivityIndicator color={COLORS.textOnAccent} /> : <Text style={styles.primaryText}>Turn on reminders</Text>}
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondary} onPress={() => onComplete(false)} disabled={isEnabling} accessibilityRole="button">
            <Text style={styles.secondaryText}>Not now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(5, 6, 10, 0.72)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: COLORS.bg2, borderRadius: 28, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  bell: { width: 112, height: 112 },
  preview: {
    flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'stretch', marginTop: 18,
    backgroundColor: COLORS.bg1, borderRadius: 18, paddingVertical: 11, paddingHorizontal: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  previewIcon: { width: 38, height: 38, borderRadius: 9 },
  previewText: { flex: 1, minWidth: 0 },
  previewTop: { flexDirection: 'row', justifyContent: 'space-between' },
  previewApp: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  previewTime: { fontSize: 12, color: COLORS.textMuted },
  previewTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginTop: 1 },
  previewBody: { fontSize: 14, color: COLORS.textSecondary },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center', marginTop: 22 },
  body: { fontSize: 16, lineHeight: 22, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 300 },
  primary: { alignSelf: 'stretch', backgroundColor: COLORS.accent, borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  primaryBusy: { opacity: 0.7 },
  primaryText: { color: COLORS.textOnAccent, fontSize: 17, fontWeight: '800' },
  secondary: { paddingVertical: 14, paddingHorizontal: 24 },
  secondaryText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '600' },
});
