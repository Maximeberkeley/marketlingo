/**
 * After sign-up the learner lands on Home, and a couple of seconds later Leo offers the app tour,
 * with a Skip. Only for learners who just finished onboarding (lib/tourOffer) and have not seen the
 * tour; it waits while a lesson or an achievement is on screen, and Home holds its Leo popups until it is answered.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOWS } from '../../lib/constants';
import { storage } from '../../lib/storage';
import { clearTourOffer, isTourOfferPending } from '../../lib/tourOffer';
import { triggerHaptic } from '../../lib/haptics';
import { LeoAnimated } from '../mascot/LeoAnimated';
import { FeatureTour } from '../onboarding/FeatureTour';

const DELAY_MS = 2500;

export function TourOffer({ blocked, marketId, goal, onActiveChange }: {
  blocked: boolean; marketId?: string | null; goal?: string | null;
  /** True while the offer (or the tour) is still to come, so Home can hold its Leo popups. */
  onActiveChange?: (active: boolean) => void;
}) {
  const [eligible, setEligible] = useState(false);
  const [offer, setOffer] = useState(false);
  const [touring, setTouring] = useState(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([isTourOfferPending(), storage.hasSeenFeatureTour().catch(() => false)]).then(([pending, seen]) => {
      if (!alive) return;
      if (pending && !seen) setEligible(true);
      else if (pending) void clearTourOffer();
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => { onActiveChange?.(eligible); }, [eligible]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!eligible || blocked || offer || touring) return;
    const t = setTimeout(() => setOffer(true), DELAY_MS);
    return () => clearTimeout(t);
  }, [eligible, blocked, offer, touring]);

  const finish = async () => {
    setOffer(false);
    setTouring(false);
    setEligible(false);
    await Promise.all([storage.setFeatureTourSeen().catch(() => {}), clearTourOffer()]);
  };

  if (!eligible) return null;
  return (
    <>
      <Modal visible={offer && !blocked} transparent animationType="fade" onRequestClose={() => void finish()}>
        <View style={styles.scrim}>
          <View style={styles.card}>
            <LeoAnimated clip="leo-wave-loop" size={130} fallback="waving" />
            <Text style={styles.title}>Want me to show you around?</Text>
            <Text style={styles.body}>A quick tour of your course, practice and Leo. About 30 seconds.</Text>
            <Pressable style={styles.primary} accessibilityRole="button"
              onPress={() => { void triggerHaptic('medium'); setOffer(false); setTouring(true); }}>
              <Text style={styles.primaryText}>Show me</Text>
            </Pressable>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => void finish()}>
              <Text style={styles.skip}>Skip for now</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      <FeatureTour visible={touring} marketId={marketId ?? null} goal={(goal ?? 'curiosity') as never} onComplete={() => void finish()} />
    </>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(15, 17, 26, 0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, borderRadius: 26, backgroundColor: COLORS.bg2, padding: 22, alignItems: 'center', ...SHADOWS.md },
  title: { marginTop: 10, fontSize: 22, lineHeight: 28, fontWeight: '900', color: COLORS.textPrimary, textAlign: 'center' },
  body: { marginTop: 6, fontSize: 15, lineHeight: 21, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
  primary: { marginTop: 18, alignSelf: 'stretch', height: 54, borderRadius: 18, backgroundColor: COLORS.accentFill, alignItems: 'center', justifyContent: 'center', ...SHADOWS.accent },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  skip: { marginTop: 14, fontSize: 15, fontWeight: '800', color: COLORS.textMuted },
});
