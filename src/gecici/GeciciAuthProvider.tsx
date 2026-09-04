import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  AuthError,
  type AppUser,
  type UseAuth,
  type UseVehicles,
  type Vehicle,
  type VehicleInput,
} from '@/gecici/sozlesme';

/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — Mirza'nın Firebase hook'ları gelene kadar bellekte çalışan sahte
 *  kimlik/araç katmanı. Bu dosya silinecek.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Neden var: ekranların gerçekten tıklanabilir olması için. Kayıt ol → profil
 * → araç ekle akışının tamamı bugün test edilebiliyor, Firebase bağlanınca
 * sadece veri kaynağı değişiyor.
 *
 * Neyi taklit ETMİYOR: kalıcılık. Uygulama kapanınca her şey siliniyor.
 * Bu kasıtlı — kalıcı gibi davransa, gerçek Firestore bağlanmadan "çalışıyor"
 * sanıp eksik kalan işi gözden kaçırabiliriz.
 */

type Kayit = { user: AppUser; sifre: string };

type Store = UseAuth & UseVehicles;

const GeciciContext = createContext<Store | null>(null);

/** Ağ gecikmesini taklit et — yükleniyor durumları gerçekten görünsün diye. */
function bekle(ms = 600) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

let sayac = 0;
const yeniId = (onek: string) => `${onek}-${++sayac}`;

export function GeciciAuthProvider({ children }: { children: ReactNode }) {
  const [kayitlar, setKayitlar] = useState<Kayit[]>([]);
  const [user, setUser] = useState<AppUser | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(false);

  const signUp = useCallback(
    async (email: string, sifre: string, displayName: string) => {
      await bekle();
      const normalize = email.trim().toLowerCase();
      if (kayitlar.some((k) => k.user.email === normalize)) {
        throw new AuthError(
          'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.',
          'auth/email-already-in-use',
        );
      }
      const yeni: AppUser = {
        id: yeniId('user'),
        email: normalize,
        displayName: displayName.trim(),
      };
      setKayitlar((ö) => [...ö, { user: yeni, sifre }]);
      setUser(yeni);
    },
    [kayitlar],
  );

  const signIn = useCallback(
    async (email: string, sifre: string) => {
      await bekle();
      const normalize = email.trim().toLowerCase();
      const kayit = kayitlar.find((k) => k.user.email === normalize);
      if (!kayit || kayit.sifre !== sifre) {
        throw new AuthError('E-posta veya şifre hatalı.', 'auth/invalid-credential');
      }
      setUser(kayit.user);
    },
    [kayitlar],
  );

  const signOut = useCallback(async () => {
    await bekle(200);
    setUser(null);
    setVehicles([]);
  }, []);

  const add = useCallback(
    async (input: VehicleInput) => {
      if (!user) throw new AuthError('Araç eklemek için giriş yapmalısın.');
      setLoading(true);
      try {
        await bekle(400);
        setVehicles((ö) => [...ö, { ...input, id: yeniId('vehicle'), userId: user.id }]);
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  const update = useCallback(async (id: string, input: VehicleInput) => {
    setLoading(true);
    try {
      await bekle(400);
      setVehicles((ö) => ö.map((v) => (v.id === id ? { ...v, ...input } : v)));
    } finally {
      setLoading(false);
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    setLoading(true);
    try {
      await bekle(300);
      setVehicles((ö) => ö.filter((v) => v.id !== id));
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo<Store>(
    () => ({
      user,
      // Sahte katmanda beklenecek bir oturum yok; gerçek hook'ta Firebase'in
      // ilk cevabı gelene kadar true olacak.
      initializing: false,
      signIn,
      signUp,
      signOut,
      vehicles,
      loading,
      add,
      update,
      remove,
    }),
    [user, signIn, signUp, signOut, vehicles, loading, add, update, remove],
  );

  return <GeciciContext.Provider value={value}>{children}</GeciciContext.Provider>;
}

function useStore(): Store {
  const ctx = useContext(GeciciContext);
  if (!ctx) {
    throw new Error('GeciciAuthProvider ağacın içinde değil — App.tsx içine sarmalanmalı.');
  }
  return ctx;
}

/** Mirza'nın `@/hooks/useAuth` hook'u gelince buranın yerini o alacak. */
export function useAuth(): UseAuth {
  const { user, initializing, signIn, signUp, signOut } = useStore();
  return { user, initializing, signIn, signUp, signOut };
}

/** Mirza'nın `@/hooks/useVehicles` hook'u gelince buranın yerini o alacak. */
export function useVehicles(): UseVehicles {
  const { vehicles, loading, add, update, remove } = useStore();
  return { vehicles, loading, add, update, remove };
}
