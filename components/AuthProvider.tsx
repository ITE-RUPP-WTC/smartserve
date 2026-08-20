"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

// Our user profile, stored in the Firestore "users" collection
export type AppUser = {
  uid: string;
  email: string;
  fullName: string;
  phone?: string;
  role: "customer" | "provider" | "admin";
  location?: string;
  status?: string;
};

type AuthContextType = {
  firebaseUser: User | null; // the Firebase login account
  user: AppUser | null;      // our profile (with role)
  loading: boolean;          // true while checking login state
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  firebaseUser: null,
  user: null,
  loading: true,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubDoc: (() => void) | null = null;

    // Fires whenever someone logs in or out
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);

      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }

      if (fbUser) {
        // Listen LIVE to this user's profile document
        unsubDoc = onSnapshot(
          doc(db, "users", fbUser.uid),
          (snap) => {
            if (snap.exists()) {
              setUser({ uid: fbUser.uid, ...snap.data() } as AppUser);
            } else {
              setUser(null);
            }
            setLoading(false);
          },
          () => {
            setUser(null);
            setLoading(false);
          }
        );
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubDoc) unsubDoc();
    };
  }, []);

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, user, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Shortcut hook: const { user, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}

// Where each role goes after login
export function dashboardPath(role?: string): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "provider") return "/provider/dashboard";
  return "/dashboard";
}