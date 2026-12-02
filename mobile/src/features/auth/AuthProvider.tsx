import { makeRedirectUri } from "expo-auth-session";
import * as QueryParams from "expo-auth-session/build/QueryParams";
import * as Linking from "expo-linking";
import Constants from "expo-constants";
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { Platform } from "react-native";

import { supabase, supabaseConfig } from "@/lib/supabase";
import {
  DEV_PERSONAS,
  getInitialDevPersonaKey,
  persistDevPersonaKey,
  type DevPersonaKey,
} from "@/features/auth/dev-persona";

type AuthProfile = {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
};

type AuthContextValue = {
  initialized: boolean;
  session: Session | null;
  user: User | null;
  profile: AuthProfile | null;
  isAdmin: boolean;
  isSendingMagicLink: boolean;
  pendingEmail: string;
  lastError: string | null;
  lastInfo: string | null;
  redirectTo: string;
  devPersonaKey: DevPersonaKey | null;
  clearAuthMessage: () => void;
  sendMagicLink: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  switchDevPersona: (nextPersona: DevPersonaKey) => void;
};

const fallbackRedirect = "synclift://auth/callback";
const devBypassEnabled = Platform.OS === "web" && process.env.EXPO_PUBLIC_DEV_BYPASS_AUTH === "true";

function createDevUser(devPersonaKey: DevPersonaKey) {
  const devPersona = DEV_PERSONAS[devPersonaKey];
  return {
    id: devPersona.id,
    app_metadata: { provider: "dev-bypass", providers: ["dev-bypass"] },
    user_metadata: {
      display_name: devPersona.displayName
    },
    aud: "authenticated",
    created_at: "2026-03-12T00:00:00.000Z",
    email: devPersona.email
  } as User;
}

function createDevSession(devUser: User) {
  return {
    access_token: "dev-bypass-access-token",
    refresh_token: "dev-bypass-refresh-token",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: devUser
  } as Session;
}

const AuthContext = createContext<AuthContextValue>({
  initialized: true,
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  isSendingMagicLink: false,
  pendingEmail: "",
  lastError: null,
  lastInfo: null,
  redirectTo: fallbackRedirect,
  devPersonaKey: null,
  clearAuthMessage: () => undefined,
  sendMagicLink: async () => false,
  signOut: async () => undefined,
  switchDevPersona: () => undefined,
});

export function AuthProvider({ children }: PropsWithChildren) {
  const url = Linking.useURL();
  const handledUrlRef = useRef<string | null>(null);
  const configuredScheme = Constants.expoConfig?.scheme;
  const scheme = Array.isArray(configuredScheme) ? configuredScheme[0] : configuredScheme ?? "synclift";
  const redirectTo = makeRedirectUri({
    scheme,
    path: "auth/callback"
  });

  const [initialized, setInitialized] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSendingMagicLink, setIsSendingMagicLink] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastInfo, setLastInfo] = useState<string | null>(null);
  const [devPersonaKey, setDevPersonaKey] = useState<DevPersonaKey>(() =>
    getInitialDevPersonaKey(),
  );

  useEffect(() => {
    let isMounted = true;

    if (devBypassEnabled) {
      const devPersona = DEV_PERSONAS[devPersonaKey];
      const devUser = createDevUser(devPersonaKey);
      const devSession = createDevSession(devUser);
      setSession(devSession);
      setUser(devUser);
      setProfile({
        id: devUser.id,
        email: devUser.email ?? null,
        displayName: devPersona.displayName,
        avatarUrl: devPersona.avatarUrl
      });
      setIsAdmin(devPersona.isAdmin);
      setLastInfo(`Dev auth bypass is active on web (${devPersona.key}).`);
      setInitialized(true);
      return () => {
        isMounted = false;
      };
    }

    async function bootstrap() {
      if (!supabase) {
        if (isMounted) {
          setInitialized(true);
        }
        return;
      }

      const {
        data: { session: existingSession },
        error
      } = await supabase.auth.getSession();

      if (!isMounted) {
        return;
      }

      if (error) {
        setLastError(error.message);
      }

      setSession(existingSession);
      setUser(existingSession?.user ?? null);

      if (existingSession?.user) {
        await hydrateUser(existingSession.user);
      }

      setInitialized(true);
    }

    void bootstrap();

    const subscription = supabase?.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession?.user || event === "SIGNED_OUT") {
        setProfile(null);
        setIsAdmin(false);
        setPendingEmail("");

        if (event === "SIGNED_OUT") {
          setLastInfo("Signed out.");
        }

        return;
      }

      // Supabase calls awaited inside this callback deadlock: setSession() and sign-in hold the
      // auth lock while they notify listeners. Load the profile after the callback has returned.
      const signedInUser = nextSession.user;
      setTimeout(() => {
        if (!isMounted) {
          return;
        }

        void hydrateUser(signedInUser).then(() => {
          if (isMounted && event === "SIGNED_IN") {
            setPendingEmail("");
            setLastInfo("Magic link confirmed.");
          }
        });
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [devPersonaKey]);

  useEffect(() => {
    if (devBypassEnabled) {
      return;
    }

    if (!url || handledUrlRef.current === url) {
      return;
    }

    handledUrlRef.current = url;
    void createSessionFromUrl(url);
  }, [url]);

  async function hydrateUser(nextUser: User) {
    if (!supabase) {
      return;
    }

    const { error: bootstrapError } = await supabase.rpc("ensure_default_group_membership");

    if (bootstrapError) {
      setLastError(bootstrapError.message);
    }

    const [{ data: profileData, error: profileError }, { data: memberships, error: membershipError }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("id, email, display_name, avatar_url")
          .eq("id", nextUser.id)
          .maybeSingle(),
        supabase
          .from("group_members")
          .select("role, status")
          .eq("profile_id", nextUser.id)
          .eq("status", "active")
      ]);

    if (profileError) {
      setLastError(profileError.message);
    }

    if (membershipError) {
      setLastError(membershipError.message);
    }

    setProfile({
      id: nextUser.id,
      email: profileData?.email ?? nextUser.email ?? null,
      displayName:
        profileData?.display_name ??
        (typeof nextUser.user_metadata?.display_name === "string" ? nextUser.user_metadata.display_name : null) ??
        null,
      avatarUrl: profileData?.avatar_url ?? null
    });

    setIsAdmin(Boolean(memberships?.some((membership) => membership.role === "admin")));
  }

  async function createSessionFromUrl(nextUrl: string) {
    if (devBypassEnabled) {
      return;
    }

    if (!supabase) {
      return;
    }

    setLastError(null);

    const { params, errorCode } = QueryParams.getQueryParams(nextUrl);

    if (errorCode) {
      setLastError(errorCode);
      return;
    }

    const accessToken = typeof params.access_token === "string" ? params.access_token : null;
    const refreshToken = typeof params.refresh_token === "string" ? params.refresh_token : null;

    if (!accessToken || !refreshToken) {
      return;
    }

    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken
    });

    if (error) {
      setLastError(error.message);
      return;
    }

    if (!data.session) {
      return;
    }

    // setSession() emits SIGNED_IN, and the onAuthStateChange listener loads the profile.
    setSession(data.session);
    setUser(data.session.user);
    setPendingEmail("");
    setLastInfo("Magic link confirmed.");
  }

  async function sendMagicLink(email: string) {
    if (devBypassEnabled) {
      setLastError(null);
      setLastInfo("Dev auth bypass is active. Restart with EXPO_PUBLIC_DEV_BYPASS_AUTH=false to test real email sign-in.");
      return false;
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setLastError("Enter an email address.");
      return false;
    }

    if (!supabase || !supabaseConfig.configured) {
      setLastError("Supabase environment variables are not configured yet.");
      return false;
    }

    setIsSendingMagicLink(true);
    setLastError(null);
    setLastInfo(null);

    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: redirectTo
      }
    });

    setIsSendingMagicLink(false);

    if (error) {
      setLastError(error.message);
      return false;
    }

    setPendingEmail(normalizedEmail);
    setLastInfo(`Magic link sent to ${normalizedEmail}.`);
    return true;
  }

  async function signOut() {
    if (devBypassEnabled) {
      setLastError(null);
      setLastInfo("Dev auth bypass is active. Disable EXPO_PUBLIC_DEV_BYPASS_AUTH in mobile/.env to restore real sign-in.");
      return;
    }

    if (!supabase) {
      return;
    }

    setLastError(null);
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLastError(error.message);
    }
  }

  function switchDevPersona(nextPersona: DevPersonaKey) {
    if (!devBypassEnabled) {
      return;
    }

    persistDevPersonaKey(nextPersona);
    setDevPersonaKey(nextPersona);
    setLastError(null);
  }

  return (
    <AuthContext.Provider
      value={{
        initialized,
        session,
        user,
        profile,
        isAdmin,
        isSendingMagicLink,
        pendingEmail,
        lastError,
        lastInfo,
        redirectTo,
        devPersonaKey: devBypassEnabled ? devPersonaKey : null,
        clearAuthMessage: () => {
          setLastError(null);
          setLastInfo(null);
        },
        sendMagicLink,
        signOut,
        switchDevPersona
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthSession() {
  return useContext(AuthContext);
}
