import { createContext, useContext, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock user database
const mockUsers: { email: string; password: string; name: string }[] = [];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  const login = async (email: string, password: string): Promise<boolean> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Demo login or check mock users
    if ((email === "demo@sla.gov" && password === "demo123") || 
        mockUsers.some((u) => u.email === email && u.password === password)) {
      const foundUser = mockUsers.find((u) => u.email === email);
      const userData: User = {
        id: "1",
        email,
        name: foundUser?.name || "Demo User",
        role: "Administrator",
      };
      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));
      toast.success("Welcome back!", {
        description: `Logged in as ${userData.name}`,
      });
      return true;
    }

    toast.error("Invalid credentials", {
      description: "Please check your email and password",
    });
    return false;
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Check if user exists
    if (mockUsers.some((u) => u.email === email)) {
      toast.error("User already exists", {
        description: "Please use a different email address",
      });
      return false;
    }

    // Add to mock database
    mockUsers.push({ email, password, name });

    const userData: User = {
      id: String(mockUsers.length),
      email,
      name,
      role: "User",
    };
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    toast.success("Account created!", {
      description: `Welcome, ${name}!`,
    });
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
    toast.success("Logged out successfully");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
