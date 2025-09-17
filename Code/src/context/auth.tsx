import { createContext, useContext, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { showToast } from "@/components/utility/toastifyUtil";

interface AuthContextType {
  customer: Customer | null;
  login_user: (customer: Customer) => void;
  logout_user: () => void;
  staff: Staff | null;
  login_staff: (staff: Staff) => void;
  logout_staff: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);

  useEffect(() => {
    async function fetchCustomer() {
      const user = await invoke<Customer | null>("get_current_user");
      if (user) setCustomer(user);
      else setCustomer(null);
    }
    fetchCustomer();
  }, []);

  useEffect(() => {
    async function fetchStaff() {
      const staff = await invoke<Staff | null>("get_current_staff");
      if (staff) setStaff(staff);
      else setStaff(null);
    }
    fetchStaff();
  }, []);

  useEffect(() => {
    let timeout: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (customer) {
          showToast("You have been logged out due to inactivity.", "info");
          logout_user();
          console.log("Customer logged out due to inactivity.");
          window.location.href = "/login";
        }
      }, 60 * 1000);
    };

    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keydown", resetTimer);
    window.addEventListener("click", resetTimer);
    window.addEventListener("scroll", resetTimer);
    window.addEventListener("touchstart", resetTimer);

    resetTimer();

    return () => {
      clearTimeout(timeout);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      window.removeEventListener("click", resetTimer);
      window.removeEventListener("scroll", resetTimer);
      window.removeEventListener("touchstart", resetTimer);
    };
  }, [customer, staff]);

  const login_user = async (customer: Customer) => {
    await invoke("login_user", {
      user: customer,
    });
    setCustomer(customer);
  };

  const logout_user = async () => {
    console.log("Called");
    await invoke("logout_user", {});
    setCustomer(null);
  };

  const login_staff = async (staff: Staff) => {
    await invoke("login_staff", {
      staff,
    });
    setStaff(staff);
  };

  const logout_staff = async () => {
    console.log("Called");
    await invoke("logout_staff", {});
    setStaff(null);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        login_user,
        logout_user,
        staff,
        login_staff,
        logout_staff,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
