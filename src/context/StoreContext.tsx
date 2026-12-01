"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem, UserSessionDTO } from "@/types/store";

interface ToastMessage {
  id: string;
  title: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  user: UserSessionDTO | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotalCents: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addCartItem: (item: Omit<CartItem, "id">) => void;
  updateCartQuantity: (id: string, quantity: number) => void;
  removeCartItem: (id: string) => void;
  clearCart: () => void;
  notify: (title: string, type?: ToastMessage["type"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_STORAGE_KEY = "top_acaiteria_cart_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSessionDTO | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (title: string, type: ToastMessage["type"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // ignore storage error
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota error
    }
  }, [cart, cartHydrated]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    notify("Você saiu da sua conta.", "info");
  }, [notify]);

  const addCartItem = useCallback(
    (incoming: Omit<CartItem, "id">) => {
      setCart((prev) => {
        if (incoming.type === "PRODUCT" && incoming.productId) {
          const idx = prev.findIndex(
            (i) =>
              i.type === "PRODUCT" &&
              i.productId === incoming.productId &&
              i.selectedSize === incoming.selectedSize &&
              (i.notes || "") === (incoming.notes || "")
          );
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = {
              ...copy[idx],
              quantity: copy[idx].quantity + incoming.quantity,
            };
            return copy;
          }
        }
        const id = `ci-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        return [...prev, { ...incoming, id }];
      });
      notify(`${incoming.name} adicionado ao carrinho!`, "success");
      setIsCartOpen(true);
    },
    [notify]
  );

  const updateCartQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  }, []);

  const removeCartItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart]
  );

  const cartSubtotalCents = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0),
    [cart]
  );

  return (
    <StoreContext.Provider
      value={{
        user,
        loadingUser,
        refreshUser,
        logout,
        cart,
        cartCount,
        cartSubtotalCents,
        isCartOpen,
        setIsCartOpen,
        addCartItem,
        updateCartQuantity,
        removeCartItem,
        clearCart,
        notify,
      }}
    >
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 text-sm font-semibold shadow-2xl border backdrop-blur-md transition-all ${
              t.type === "success"
                ? "bg-emerald-950/90 border-emerald-400/50 text-emerald-100"
                : t.type === "error"
                ? "bg-rose-950/90 border-rose-400/50 text-rose-100"
                : "bg-purple-950/90 border-yellow-400/50 text-yellow-100"
            }`}
          >
            {t.title}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore deve ser usado dentro de StoreProvider");
  return ctx;
}
