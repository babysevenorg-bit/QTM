import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Logo } from '../../src/components/Logo';
import { api } from '../../src/lib/api';
import { USE_MOCK } from '../../src/lib/config';
import { useAuthStore } from '../../src/store/auth';
import { colors, radius, space } from '../../src/theme';

export default function SignIn() {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const signIn = useAuthStore((s) => s.signIn);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const request = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address');
      return;
    }
    setBusy(true); setError(null);
    try {
      await api.requestOtp(email.trim());
      setStep('otp');
      setSeconds(60);
    } catch (e: any) {
      setError(e?.message ?? 'Could not send code');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value: string) => {
    const clean = value.replace(/\D/g, '').slice(0, 6);
    setCode(clean);
    setError(null);
    if (clean.length !== 6) return;
    setBusy(true);
    try {
      const res = await api.verifyOtp(email.trim(), clean);
      await signIn(res.token, res.user);
      router.replace('/(tabs)/trade');
    } catch (e: any) {
      setError(e?.message ?? 'Could not verify code');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.top}>
        <Logo />
        <Text style={styles.title}>Trade the move.</Text>
        <Text style={styles.subtitle}>
          Live crypto prices. Transparent results. Every settlement shows its source.
        </Text>
      </View>

      <View style={styles.form}>
        {step === 'email' ? (
          <>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
            <Pressable onPress={request} disabled={busy} style={[styles.cta, busy && styles.ctaDisabled]}>
              {busy ? <ActivityIndicator color={colors.bg} /> : <Text style={styles.ctaText}>Continue</Text>}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.label}>6-DIGIT CODE</Text>
            <TextInput
              value={code}
              onChangeText={verify}
              placeholder="••••••"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              style={[styles.input, styles.otpInput]}
              maxLength={6}
              autoFocus
            />
            <Text style={styles.hint}>
              {USE_MOCK ? 'Demo mode — any 6 digits work.' : `Sent to ${email}`}
            </Text>
            <Pressable onPress={request} disabled={seconds > 0 || busy} style={[styles.cta, (busy || seconds > 0) && styles.ctaDisabled]}>
              {busy ? (
                <ActivityIndicator color={colors.bg} />
              ) : (
                <Text style={styles.ctaText}>{seconds > 0 ? `Resend in 0:${String(seconds).padStart(2, '0')}` : 'Resend code'}</Text>
              )}
            </Pressable>
            <Pressable onPress={() => { setStep('email'); setCode(''); setError(null); }}>
              <Text style={styles.back}>Use a different email</Text>
            </Pressable>
          </>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <Text style={styles.foot}>qtm · Quantam Trade Dynamics · v1.0.0</Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.xl, justifyContent: 'space-between' },
  top: { marginTop: 60, gap: space.lg },
  title: { color: colors.text, fontSize: 34, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, maxWidth: 320 },
  form: { gap: space.md },
  label: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  input: {
    height: 54, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 16, fontSize: 16,
  },
  otpInput: { textAlign: 'center', fontSize: 28, letterSpacing: 12, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: 11 },
  cta: { height: 54, borderRadius: radius.md, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  ctaDisabled: { backgroundColor: colors.surface2 },
  ctaText: { color: colors.bg, fontWeight: '900', fontSize: 16 },
  back: { color: colors.accent, fontSize: 12, textAlign: 'center', marginTop: space.sm },
  error: { color: colors.down, fontSize: 12 },
  foot: { color: colors.muted, fontSize: 10, textAlign: 'center' },
});
