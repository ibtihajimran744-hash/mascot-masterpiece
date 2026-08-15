import { useCallback, useState } from "react";

/**
 * Demo customer session for the student app.
 *
 * The customer login is a demo credential (see /login) — there is no signup
 * on the public site, so the session lives in localStorage. The admin side
 * uses the real Convex Auth session (email code flow) instead.
 */

const CUSTOMER_KEY = "zorbi_customer";

export interface DemoCustomer {
  username: string;
  name: string;
  loginAt: number;
}

export function getDemoCustomer(): DemoCustomer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoCustomer;
    return parsed && typeof parsed.username === "string" ? parsed : null;
  } catch {
    return null;
  }
}

export function setDemoCustomer(customer: DemoCustomer): void {
  window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
}

export function clearDemoCustomer(): void {
  window.localStorage.removeItem(CUSTOMER_KEY);
}

/** React binding for the customer app shell (greeting + sign out). */
export function useDemoAuth() {
  const [customer, setCustomer] = useState<DemoCustomer | null>(() =>
    getDemoCustomer(),
  );

  const signOut = useCallback(() => {
    clearDemoCustomer();
    setCustomer(null);
  }, []);

  return {
    customer,
    name: customer?.name ?? "Fahad",
    username: customer?.username ?? "Student",
    isAuthenticated: customer !== null,
    signOut,
  };
}
