import { createContext, useCallback, useEffect, useState } from "react";
import { luxeApi } from "../services/api";

export const LuxeContext = createContext(null);

export function LuxeProvider({ children }) {
  const [authReady, setAuthReady] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [cartSubtotal, setCartSubtotal] = useState(0);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const showToast = useCallback((message, action = null) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, action }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const me = await luxeApi.getMe();
      setLoggedIn(Boolean(me.loggedIn));
      setUser(me.user || null);
      setCartCount(Number(me.cartCount || 0));
      setWishlistIds(Array.isArray(me.wishlistIds) ? me.wishlistIds : []);
    } catch (err) {
      console.error("Failed to load session:", err);
    } finally {
      setAuthReady(true);
    }
  }, []);

  const fetchCart = useCallback(async () => {
    const data = await luxeApi.getCart();
    setCartItems(data.items || []);
    setCartCount(Number(data.count || 0));
    setCartSubtotal(Number(data.subtotal || 0));
    return data;
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const openCartDrawer = useCallback(async () => {
    setDrawerOpen(true);
    try {
      await fetchCart();
    } catch (err) {
      showToast(err.message);
    }
  }, [fetchCart, showToast]);

  const closeCartDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const addToCart = useCallback(
    async (productId, options = {}) => {
      const data = await luxeApi.addToCart({
        productId,
        size: options.size || "M",
        color: options.color || "Default",
        qty: options.qty || 1
      });
      setCartItems(data.items || []);
      setCartCount(Number(data.count || 0));
      setCartSubtotal(Number(data.subtotal || 0));
      if (!options.silent) {
        setDrawerOpen(true);
      }
      return data;
    },
    []
  );

  const updateCartItemQty = useCallback(async (cartItemId, qty) => {
    const data = await luxeApi.updateCartQty(cartItemId, qty);
    setCartItems(data.items || []);
    setCartCount(Number(data.count || 0));
    setCartSubtotal(Number(data.subtotal || 0));
    return data;
  }, []);

  const removeCartItem = useCallback(
    async (cartItemId) => {
      const data = await luxeApi.removeCartItem(cartItemId);
      setCartItems(data.items || []);
      setCartCount(Number(data.count || 0));
      setCartSubtotal(Number(data.subtotal || 0));
      showToast("Item removed from your bag.");
      return data;
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (productId) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      const res = await luxeApi.toggleWishlist(productId);
      if (res.added) {
        setWishlistIds((prev) => (prev.includes(productId) ? prev : [...prev, productId]));
        showToast("Saved to your wishlist.");
      } else {
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        showToast("Removed from wishlist.");
      }
      return res.added;
    },
    [showToast]
  );

  const loginWithPassword = useCallback(
    async (email, password) => {
      const res = await luxeApi.loginPassword(email, password);
      await refreshSession();
      return res;
    },
    [refreshSession]
  );

  const loginDemo = useCallback(async () => {
    const res = await luxeApi.loginDemo();
    await refreshSession();
    return res;
  }, [refreshSession]);

  const loginSocial = useCallback(
    async (email, name) => {
      const res = await luxeApi.loginSocial(email, name);
      await refreshSession();
      return res;
    },
    [refreshSession]
  );

  const signupUser = useCallback(
    async (payload) => {
      const res = await luxeApi.signup(payload);
      await refreshSession();
      return res;
    },
    [refreshSession]
  );

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const openConfirm = useCallback((config) => {
    setConfirmState(config);
  }, []);

  const performLogout = useCallback(
    async (onLoggedOut) => {
      try {
        await luxeApi.logout();
      } catch (err) {
        console.error(err);
      }
      await refreshSession();
      showToast("You have been logged out.");
      if (typeof onLoggedOut === "function") onLoggedOut();
    },
    [refreshSession, showToast]
  );

  const promptLogout = useCallback(
    (onLoggedOut) => {
      openConfirm({
        title: "Log out of LUXE?",
        message:
          "Are you sure you want to log out of your account? Your saved bag, wishlist, and order history remain safely stored in our database.",
        confirmText: "Yes, Logout",
        cancelText: "Stay Logged In",
        danger: true,
        isLogout: true,
        onConfirm: () => performLogout(onLoggedOut)
      });
    },
    [openConfirm, performLogout]
  );

  return (
    <LuxeContext.Provider
      value={{
        authReady,
        loggedIn,
        user,
        cartCount,
        cartItems,
        cartSubtotal,
        wishlistIds,
        drawerOpen,
        toasts,
        confirmState,
        showToast,
        refreshSession,
        fetchCart,
        openCartDrawer,
        closeCartDrawer,
        addToCart,
        updateCartItemQty,
        removeCartItem,
        isWishlisted,
        toggleWishlist,
        loginWithPassword,
        loginDemo,
        loginSocial,
        signupUser,
        openConfirm,
        closeConfirm,
        promptLogout
      }}
    >
      {children}
    </LuxeContext.Provider>
  );
}
