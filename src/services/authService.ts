import apiClient from "../apis/apiClient";
import type { ApiResponse } from "../apis/apiResponse";
import type { User } from "../model/User";
import { sessionStore } from "./sessionStore";

const STORAGE_KEY_USER = "kp_computer_user_session";
const STORAGE_KEY_TOKEN = "token";
const STORAGE_KEY_AVATARS = "kp_user_persistent_avatars";

// Same public OAuth client ID that LoginPage/RegisterPage fall back to (not a secret).
const GOOGLE_CLIENT_ID_FALLBACK =
  "819190143418-qggekoatbll1ehtuv9ums8vn7mb90414.apps.googleusercontent.com";

// Safe LocalStorage setter with quota protection
const safeSetLocalStorage = (key: string, value: string): void => {
  const target = key === STORAGE_KEY_AVATARS ? localStorage : sessionStore();
  try {
    target.setItem(key, value);
  } catch (err: any) {
    console.warn(`LocalStorage quota warning on '${key}'. Purging heavy caches...`, err);
    try {
      // 1. First remove heavy avatar maps
      localStorage.removeItem(STORAGE_KEY_AVATARS);
      target.setItem(key, value);
    } catch {
      // 2. If key is user session, strip avatar and save essential data only
      if (key === STORAGE_KEY_USER) {
        try {
          const parsed = JSON.parse(value);
          delete parsed.avatar;
          target.setItem(key, JSON.stringify(parsed));
          return;
        } catch {}
      }
      // 3. Fallback: preserve token and retry
      try {
        localStorage.clear();
        target.setItem(key, value);
      } catch {}
    }
  }
};

const getStoredAvatar = (email: string): string | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AVATARS);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[email.toLowerCase()] || null;
  } catch {
    return null;
  }
};

const setStoredAvatar = (email: string, avatar: string): void => {
  try {
    // Only store reasonably sized avatar strings (under 200KB)
    if (avatar && avatar.length > 200000) {
      console.warn("Avatar too large to cache in LocalStorage. Skipping raw cache.");
      return;
    }
    const raw = localStorage.getItem(STORAGE_KEY_AVATARS);
    const map = raw ? JSON.parse(raw) : {};
    map[email.toLowerCase()] = avatar;
    safeSetLocalStorage(STORAGE_KEY_AVATARS, JSON.stringify(map));
  } catch {}
};

export interface AuthLogin {
  email: string;
  password?: string;
}

export interface AuthRegister {
  fullName: string;
  email: string;
  password?: string;
}

/**
 * AUTHENTICATION SERVICE LAYER
 * ============================
 * Manages user login, registration, token persistence, and logout with quota safety.
 */
export const AuthService = {
  getCurrentUser: (): User | null => {
    try {
      const token = sessionStore().getItem(STORAGE_KEY_TOKEN);
      const data = sessionStore().getItem(STORAGE_KEY_USER);

      // Strictly require BOTH token and session data
      if (!token || !data) {
        sessionStore().removeItem(STORAGE_KEY_USER);
        sessionStore().removeItem(STORAGE_KEY_TOKEN);
        return null;
      }

      const user: User = JSON.parse(data);
      user.token = token;

      // Re-attach persistent avatar if available
      if (user.email && !user.avatar) {
        const savedAvatar = getStoredAvatar(user.email);
        if (savedAvatar) {
          user.avatar = savedAvatar;
        }
      }

      return user;
    } catch {
      sessionStore().removeItem(STORAGE_KEY_USER);
      sessionStore().removeItem(STORAGE_KEY_TOKEN);
      return null;
    }
  },

  getToken: (): string | null => {
    return sessionStore().getItem(STORAGE_KEY_TOKEN);
  },

  isAuthenticated: (): boolean => {
    return !!sessionStore().getItem(STORAGE_KEY_TOKEN) && !!sessionStore().getItem(STORAGE_KEY_USER);
  },

  saveUser: (user: User): void => {
    try {
      if (user.avatar && user.email) {
        setStoredAvatar(user.email, user.avatar);
      }
      // If avatar is excessively large, strip from session payload
      let sessionUser = { ...user };
      if (sessionUser.avatar && sessionUser.avatar.length > 150000) {
        sessionUser = { ...sessionUser, avatar: undefined };
      }
      safeSetLocalStorage(STORAGE_KEY_USER, JSON.stringify(sessionUser));
    } catch (e) {
      console.warn("Failed to persist user session:", e);
    }
  },

  login: async (payload: AuthLogin | string, passwordParam?: string): Promise<ApiResponse<User>> => {
    const emailVal = typeof payload === "string" ? payload : payload.email;
    const passVal = typeof payload === "string" ? passwordParam : payload.password;

    // Call backend API - no fallback, must be valid registered user
    const response = await apiClient.post("/auth/login", {
      email: emailVal,
      password: passVal,
    });

    const resData = response.data?.data || response.data || response;
    const rawUser = resData.user || resData;
    const token = resData.token || rawUser.token;

    if (!token) {
      throw new Error("Invalid email or password. Please register first.");
    }

    const user: User = {
      id: rawUser.id,
      fullName: rawUser.name || rawUser.fullName || emailVal.split("@")[0],
      email: rawUser.email || emailVal,
      phone: rawUser.phone || "",
      address: rawUser.address || "",
      role: rawUser.role,
      role_id: rawUser.role_id,
      email_verified_at: rawUser.email_verified_at || null,
      token,
    };

    const savedAvatar = getStoredAvatar(user.email);
    if (savedAvatar) {
      user.avatar = savedAvatar;
    }

    safeSetLocalStorage(STORAGE_KEY_TOKEN, token);
    AuthService.saveUser(user);

    return {
      success: true,
      statuscode: 200,
      message: "Login successful",
      data: user,
    };
  },

  /**
   * Google sign-in. The browser sends only Google's token (an ID token `credential`
   * or an OAuth `access_token`); the backend verifies it with Google and derives the
   * account from that verified identity. Never send an email/profile from the browser.
   */
  loginWithGoogle: async (
    tokenOrData: string | { access_token: string; mode?: 'login' | 'register' },
    mode: 'login' | 'register' = 'login'
  ): Promise<ApiResponse<User>> => {
    const payload = typeof tokenOrData === "string"
      ? { credential: tokenOrData, mode }
      : { access_token: tokenOrData.access_token, mode: tokenOrData.mode || mode };

    const response = await apiClient.post("/auth/google", payload);
    const resData = response.data?.data || response.data || response;
    const rawUser = resData.user || resData;
    const token = resData.token || rawUser.token;

    if (!token) {
      throw new Error(response.data?.message || "Failed to authenticate with Google.");
    }

    const user: User = {
      id: rawUser.id,
      fullName: rawUser.name || rawUser.fullName || rawUser.email?.split("@")[0] || "Google User",
      email: rawUser.email,
      phone: rawUser.phone || "",
      address: rawUser.address || "",
      role: rawUser.role,
      role_id: rawUser.role_id,
      email_verified_at: rawUser.email_verified_at || new Date().toISOString(),
      token,
      avatar: rawUser.avatar,
    };

    if (user.avatar && user.email) {
      setStoredAvatar(user.email, user.avatar);
    }

    safeSetLocalStorage(STORAGE_KEY_TOKEN, token);
    AuthService.saveUser(user);

    return {
      success: true,
      statuscode: 200,
      message: resData.message || "Google Login successful",
      data: user,
    };
  },

  register: async (payload: AuthRegister | string, emailParam?: string, passwordParam?: string): Promise<ApiResponse<User>> => {
    const nameVal = typeof payload === "string" ? payload : payload.fullName;
    const emailVal = typeof payload === "string" ? emailParam || "" : payload.email;
    const passVal = typeof payload === "string" ? passwordParam : payload.password;

    try {
      const response = await apiClient.post("/auth/register", {
        name: nameVal,
        fullName: nameVal,
        email: emailVal,
        password: passVal,
        password_confirmation: passVal,
      });
      const resData = response.data?.data || response.data || response;
      const rawUser = resData.user || resData;
      const token = resData.token || rawUser.token;

      const user: User = {
        id: rawUser.id || `user-${Date.now()}`,
        fullName: rawUser.name || rawUser.fullName || nameVal,
        email: rawUser.email || emailVal,
        role: rawUser.role,
        role_id: rawUser.role_id,
        email_verified_at: rawUser.email_verified_at || null,
        token,
      };

      const savedAvatar = getStoredAvatar(user.email);
      if (savedAvatar) {
        user.avatar = savedAvatar;
      }

      if (token) {
        safeSetLocalStorage(STORAGE_KEY_TOKEN, token);
      }
      AuthService.saveUser(user);

      return {
        success: true,
        statuscode: 200,
        message: "Registration successful",
        data: user,
      };
    } catch (err: any) {
      // Extract meaningful error from backend response
      const backendMsg = err?.response?.data?.message
        || err?.response?.data?.errors?.email?.[0]
        || err?.response?.data?.errors?.password?.[0];

      if (backendMsg) {
        throw new Error(backendMsg);
      }

      // Network error = server sleeping or unreachable
      if (!err?.response) {
        throw new Error("Cannot connect to server. Please wait 30 seconds and try again (server may be starting up).");
      }

      throw new Error("Registration failed. Please try again.");
    }
  },

  sendVerificationOtp: async (): Promise<{ success: boolean; message: string; expires_in?: number; preview_code?: string; already_verified?: boolean }> => {
    const response = await apiClient.post("/auth/send-verification-otp");
    const body = response.data?.data || {};
    return {
      success: !!response.data?.success,
      message: response.data?.message || "",
      expires_in: body.expires_in,
      preview_code: body.preview_code,
      already_verified: !!body.already_verified,
    };
  },

  verifyOtp: async (otp: string): Promise<ApiResponse<User>> => {
    const response = await apiClient.post("/auth/verify-otp", { otp });
    const resData = response.data?.data || response.data || response;
    const rawUser = resData.user || resData;

    const current = AuthService.getCurrentUser();
    if (current) {
      current.email_verified_at = rawUser.email_verified_at || new Date().toISOString();
      AuthService.saveUser(current);
    }

    return {
      success: true,
      statuscode: 200,
      message: response.data?.message || "Email verified successfully",
      data: current || rawUser,
    };
  },

  updateEmail: async (newEmail: string, currentPassword?: string): Promise<ApiResponse<User>> => {
    const response = await apiClient.post("/auth/update-email", {
      email: newEmail,
      password: currentPassword,
    });
    const resData = response.data?.data || response.data || response;
    const rawUser = resData.user || resData;

    const current = AuthService.getCurrentUser();
    if (current) {
      current.email = rawUser.email || newEmail;
      current.email_verified_at = null;
      AuthService.saveUser(current);
    }

    return {
      success: true,
      statuscode: 200,
      message: response.data?.message || "Email updated successfully",
      data: current || rawUser,
    };
  },

  refreshProfile: async (): Promise<User | null> => {
    try {
      const response = await apiClient.get("/auth/me");
      const rawUser = response.data?.data || response.data;
      if (!rawUser?.id) return AuthService.getCurrentUser();
      const current = AuthService.getCurrentUser();
      const merged: User = {
        ...(current || {}),
        id: rawUser.id,
        fullName: rawUser.name || current?.fullName || "",
        email: rawUser.email || current?.email || "",
        phone: rawUser.phone || "",
        address: rawUser.address || "",
        avatar: rawUser.avatar || current?.avatar,
        role: rawUser.role || current?.role,
        role_id: rawUser.role_id ?? current?.role_id,
        email_verified_at: rawUser.email_verified_at ?? current?.email_verified_at ?? null,
        token: current?.token || AuthService.getToken() || undefined,
      };
      AuthService.saveUser(merged);
      return merged;
    } catch {
      return AuthService.getCurrentUser();
    }
  },

  updateProfile: async (payload: {
    fullName?: string;
    phone?: string;
    address?: string;
    avatar?: string;
  }): Promise<ApiResponse<User>> => {
    const response = await apiClient.put("/auth/profile", {
      name: payload.fullName,
      phone: payload.phone,
      address: payload.address,
      avatar: payload.avatar,
    });
    const rawUser = response.data?.data || response.data;
    const current = AuthService.getCurrentUser();
    const updated: User = {
      ...(current || {}),
      id: rawUser?.id || current?.id || "",
      fullName: rawUser?.name ?? payload.fullName ?? current?.fullName ?? "",
      email: rawUser?.email ?? current?.email ?? "",
      phone: rawUser?.phone ?? payload.phone ?? "",
      address: rawUser?.address ?? payload.address ?? "",
      avatar: rawUser?.avatar ?? payload.avatar ?? current?.avatar,
      role: rawUser?.role || current?.role,
      role_id: rawUser?.role_id ?? current?.role_id,
      email_verified_at: rawUser?.email_verified_at ?? current?.email_verified_at ?? null,
      token: current?.token || AuthService.getToken() || undefined,
    };
    AuthService.saveUser(updated);
    return {
      success: true,
      statuscode: 200,
      message: response.data?.message || "Profile updated successfully",
      data: updated,
    };
  },

  /**
   * Opens Google's account chooser and resolves with a fresh access token.
   * Used to re-confirm identity for accounts that signed up with Google and have no
   * password they know. The backend verifies the token with Google itself.
   */
  requestGoogleAccessToken: (): Promise<string> =>
    new Promise((resolve, reject) => {
      const google = (window as any).google;
      if (!google?.accounts?.oauth2) {
        reject(new Error("Google Services are loading. Please try again in a moment."));
        return;
      }
      const client = google.accounts.oauth2.initTokenClient({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID_FALLBACK,
        scope: "email profile openid",
        callback: (tokenResponse: any) => {
          if (tokenResponse?.error || !tokenResponse?.access_token) {
            reject(new Error("Google confirmation was cancelled or failed."));
            return;
          }
          resolve(tokenResponse.access_token);
        },
        error_callback: () => reject(new Error("Google confirmation was cancelled or failed.")),
      });
      client.requestAccessToken();
    }),

  /**
   * Permanently deletes the signed-in account. The server requires proof of identity:
   * the account password, or a fresh Google access token for the same email.
   * Sent with POST because some proxies drop the body of a DELETE request.
   */
  deleteAccount: async (
    proof: { password: string } | { access_token: string }
  ): Promise<ApiResponse<void>> => {
    const response = await apiClient.post("/auth/delete-account", proof);
    AuthService.logout();
    return response.data;
  },

  logout: (): void => {
    // Ask the server to revoke the JWT. The token is captured and sent explicitly
    // because storage is cleared synchronously below, before axios's request
    // interceptor would otherwise read it. Fire-and-forget: errors are ignored so
    // logout always succeeds locally (offline, expired token, server down).
    const token = AuthService.getToken();
    if (token) {
      apiClient
        .post("/auth/logout", null, { headers: { Authorization: `Bearer ${token}` } })
        .catch(() => {});
    }

    sessionStore().removeItem(STORAGE_KEY_USER);
    sessionStore().removeItem(STORAGE_KEY_TOKEN);
    localStorage.removeItem("kp_computer_cart_items");
    localStorage.removeItem("kp_login_failed_attempts");
    localStorage.removeItem("kp_login_lockout_until");
    window.dispatchEvent(new Event("cart-updated"));
  },
};

export const authService = AuthService;
export default AuthService;
