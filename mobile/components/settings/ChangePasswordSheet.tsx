import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../../lib/constants';
import { supabase } from '../../lib/supabase';
import { MIN_PASSWORD_LENGTH, passwordProblem } from '../../lib/passwordRules';

/**
 * Change password in the app's own sheet. It replaces Alert.prompt, which exists only on iOS, so the
 * button did nothing on Android.
 */
export function ChangePasswordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const close = () => {
    setPassword(''); setConfirm(''); setError(null); setDone(false); setSaving(false);
    onClose();
  };

  const save = async () => {
    const problem = passwordProblem(password, confirm);
    if (problem) { setError(problem); return; }
    setSaving(true); setError(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Your password couldn’t be updated. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Change password</Text>
          {done ? (
            <>
              <Text style={styles.body}>Your password has been updated.</Text>
              <TouchableOpacity style={styles.primary} onPress={close} accessibilityRole="button">
                <Text style={styles.primaryText}>Done</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={t => { setPassword(t); setError(null); }}
                placeholder="New password"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                textContentType="newPassword"
                autoFocus
              />
              <TextInput
                style={styles.input}
                value={confirm}
                onChangeText={t => { setConfirm(t); setError(null); }}
                placeholder="Type it again"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                autoCapitalize="none"
                textContentType="newPassword"
                onSubmitEditing={save}
              />
              {error ? <Text style={styles.error}>{error}</Text> : <Text style={styles.hint}>At least {MIN_PASSWORD_LENGTH} characters.</Text>}
              <TouchableOpacity style={[styles.primary, saving && styles.primaryBusy]} onPress={save} disabled={saving} accessibilityRole="button">
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Update password</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondary} onPress={close} accessibilityRole="button">
                <Text style={styles.secondaryText}>Cancel</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: COLORS.bg2, borderRadius: 20, padding: 20, gap: 10 },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  body: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: COLORS.textPrimary, backgroundColor: COLORS.bg1 },
  hint: { fontSize: 13, color: COLORS.textMuted },
  error: { fontSize: 13, color: COLORS.error },
  primary: { backgroundColor: COLORS.accent, borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  primaryBusy: { opacity: 0.7 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondary: { paddingVertical: 10, alignItems: 'center' },
  secondaryText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '600' },
});
