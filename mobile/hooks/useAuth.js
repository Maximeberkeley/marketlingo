import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { supabase } from '../lib/supabase';
import { storage } from '../lib/storage';
import { log } from '../lib/logger';
import { localDateString } from '../lib/dayMath';
import { clearWidgetSnapshot } from '../lib/widgetBridge';
import { claimFunnelInstall } from '../lib/funnel';
const AuthContext = createContext(undefined);
const AUTH_STARTUP_TIMEOUT_MS = 6000;
function withAuthTimeout(request) {
    return Promise.race([
        Promise.resolve(request),
        new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Authentication startup timed out')), AUTH_STARTUP_TIMEOUT_MS);
        }),
    ]);
}
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        let mounted = true;
        const persistUserId = (nextUser) => {
            if (!nextUser)
                return;
            // Attach this phone's first-open funnel rows to the account (once per account, never blocks).
            void claimFunnelInstall(nextUser.id);
            void storage.setUserId(nextUser.id).catch((storageError) => {
                log.warn('[Auth] Failed to persist user id:', storageError);
            });
        };
        const applyAuthState = (nextSession) => {
            if (!mounted)
                return;
            setSession(nextSession ?? null);
            setUser(nextSession?.user ?? null);
            setLoading(false);
            persistUserId(nextSession?.user ?? null);
        };
        const clearLocalSession = async () => {
            await Promise.allSettled([supabase.auth.signOut(), storage.clearAll()]);
            if (!mounted)
                return;
            setSession(null);
            setUser(null);
            setLoading(false);
        };
        // Listener first to avoid missing restored sessions, but do not await inside callback.
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
            applyAuthState(nextSession ?? null);
        });
        const initializeAuth = async () => {
            try {
                const { data: { session: restoredSession }, error } = await withAuthTimeout(supabase.auth.getSession());
                if (!mounted)
                    return;
                if (error) {
                    log.error('Error checking session:', error);
                    if (error.message?.includes('user_not_found') || error.code === 'user_not_found') {
                        log.warn('[Auth] Stale session detected (user deleted), signing out');
                        await clearLocalSession();
                        return;
                    }
                    applyAuthState(null);
                    return;
                }
                if (!restoredSession) {
                    applyAuthState(null);
                    return;
                }
                try {
                    const { error: userError } = await withAuthTimeout(supabase.auth.getUser());
                    if (userError) {
                        if (userError.message?.includes('user_not_found') || userError.code === 'user_not_found') {
                            log.warn('[Auth] Stale session detected during validation, signing out');
                            await clearLocalSession();
                            return;
                        }
                        log.warn('[Auth] Session validation skipped:', userError.message);
                    }
                }
                catch (validationError) {
                    log.warn('[Auth] Session validation failed due to network issue:', validationError);
                }
                applyAuthState(restoredSession);
            }
            catch (error) {
                log.warn('[Auth] Failed to restore session:', error);
                if (mounted) {
                    setLoading(false);
                }
            }
        };
        void initializeAuth();
        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);
    const signInWithEmail = useCallback(async (email, password) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({ email, password });
            if (error)
                return { success: false, error: error.message };
            if (data.user)
                await storage.setUserId(data.user.id);
            return { success: true, error: null };
        }
        catch (error) {
            return { success: false, error: error.message || 'Sign in failed' };
        }
    }, []);
    const signUpWithEmail = useCallback(async (email, password, displayName) => {
        try {
            const cleanName = displayName?.trim().replace(/\s+/g, ' ').slice(0, 40);
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: cleanName ? { data: { display_name: cleanName } } : undefined,
            });
            if (error) {
                log.error('[Auth] Signup error:', error.message, error.status);
                return { success: false, error: error.message };
            }
            if (data.user && !data.session) {
                return { success: true, error: null, message: 'Please check your email to confirm your account' };
            }
            if (data.user)
                await storage.setUserId(data.user.id);
            return { success: true, error: null };
        }
        catch (error) {
            return { success: false, error: error.message || 'Sign up failed' };
        }
    }, []);
    const signOut = useCallback(async () => {
        try {
            await Promise.allSettled([supabase.auth.signOut(), storage.clearAll()]);
            clearWidgetSnapshot(localDateString());
            setUser(null);
            setSession(null);
            return { success: true, error: null };
        }
        catch (error) {
            return { success: false, error: error.message || 'Sign out failed' };
        }
    }, []);
    const resetPassword = useCallback(async (email) => {
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email);
            if (error)
                return { success: false, error: error.message };
            return { success: true, error: null };
        }
        catch (error) {
            return { success: false, error: error.message || 'Password reset failed' };
        }
    }, []);
    return (<AuthContext.Provider value={{
            user,
            session,
            loading,
            isAuthenticated: !!user,
            signInWithEmail,
            signUpWithEmail,
            signOut,
            resetPassword,
            refreshSession: async () => {
                try {
                    const { data: { session } } = await supabase.auth.getSession();
                    setSession(session ?? null);
                    setUser(session?.user ?? null);
                }
                catch (error) {
                    log.warn('[Auth] Failed to refresh session:', error);
                }
            },
        }}>
      {children}
    </AuthContext.Provider>);
}
export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
