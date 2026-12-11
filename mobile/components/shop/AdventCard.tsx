import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ADVENT, adventLine, doorNumber, doorState, doorsReady } from '../../lib/advent';
import { ShopIcon } from './ItemArt';
import { PressScale, Sheen, Float } from './Motion';
import { Twinkles } from './Scene';
import { LightString, Snowfall, Wiggle, XMAS, doorColors } from './Festive';
import { LeoAvatar } from './LeoAvatar';

const ADVENT_GOLD = XMAS.gold;
const REINDEER = { hat: 'holiday-antlers', glasses: 'reindeer-nose', outfit: 'holiday-collar' };

/**
 * The Advent calendar's card in the Shop: the gift box, how many doors wait, and a strip of the next doors
 * (the one that is ready bobs). Tapping it opens the calendar.
 */
export function AdventCard({ today, isOpened, onPress, lessonToday = true }: { today: string; isOpened: (day: string) => boolean; onPress: () => void; lessonToday?: boolean }) {
  const ready = doorsReady(today, isOpened);
  const openedCount = ADVENT.doors.filter(d => isOpened(d.day)).length;
  // The strip shows five doors around the first one still shut.
  const firstShut = Math.max(0, ADVENT.doors.findIndex(d => !isOpened(d.day)));
  const from = Math.min(Math.max(0, firstShut - 1), ADVENT.doors.length - 5);
  const strip = ADVENT.doors.slice(from, from + 5);
  const line = adventLine(today, openedCount, ready.length, lessonToday);

  return (
    <PressScale onPress={onPress} accessibilityLabel={`Advent calendar. ${line}. ${openedCount} of ${ADVENT.doors.length} doors opened.`}>
      <LinearGradient colors={XMAS.night} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <Twinkles w={340} h={150} color="#FDE68A" />
        <Snowfall w={360} h={190} count={9} />
        <Sheen width={380} every={5200} />
        <View style={styles.lights}><LightString w={360} sag={9} every={30} /></View>
        <View style={styles.top}>
          <Float distance={4}>
            <LeoAvatar look={REINDEER} size={64} bg="transparent" />
            <View style={styles.gift}><ShopIcon id="gift-box" size={26} /></View>
          </Float>
          <View style={{ flex: 1 }}>
            <Text maxFontSizeMultiplier={1.2} style={styles.kicker}>DEC 12 TO 24</Text>
            <Text maxFontSizeMultiplier={1.2} style={styles.title}>Advent calendar</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.line} numberOfLines={1}>{line}</Text>
          </View>
          <Feather name="chevron-right" size={22} color="#FFFFFF" />
        </View>
        <View style={styles.strip}>
          {strip.map((d, i) => {
            const s = doorState(d.day, today, isOpened);
            const c = doorColors(doorNumber(d.day), d.day === ADVENT.ends);
            const door = (
              <View style={[styles.door, { backgroundColor: c.face, borderColor: c.deep }, s === 'ready' && styles.doorReady, s === 'opened' && styles.doorOpened, s === 'locked' && { opacity: 0.6 }]}>
                {s === 'opened'
                  ? <Feather name="check" size={18} color="#FFFFFF" />
                  : <View style={styles.tag}><Text maxFontSizeMultiplier={1.1} style={styles.doorNum}>{doorNumber(d.day)}</Text></View>}
              </View>
            );
            return s === 'ready' ? <Wiggle key={d.day} phase={i * 200}>{door}</Wiggle> : <View key={d.day}>{door}</View>;
          })}
        </View>
      </LinearGradient>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 16, paddingTop: 24, overflow: 'hidden', borderWidth: 2, borderBottomWidth: 5, borderColor: '#050D26' },
  lights: { position: 'absolute', top: 0, left: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  gift: { position: 'absolute', right: -8, bottom: -4 },
  kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1.2, color: ADVENT_GOLD },
  title: { fontSize: 21, fontWeight: '900', color: '#FFFFFF', marginTop: 1 },
  line: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  strip: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  door: { width: 50, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderBottomWidth: 4 },
  doorReady: { borderColor: ADVENT_GOLD },
  doorOpened: { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.3)', borderBottomWidth: 2 },
  tag: { width: 30, height: 30, borderRadius: 15, backgroundColor: XMAS.cream, alignItems: 'center', justifyContent: 'center' },
  doorNum: { fontSize: 15, fontWeight: '900', color: XMAS.ink },
});
