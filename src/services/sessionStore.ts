/**
 * Where the login session (token and user) is kept.
 * It lives in sessionStorage only, so closing the website signs the user out
 * and every visit starts with a fresh login.
 */

// Earlier versions kept the login permanently: remove anything they left behind.
["token", "kp_computer_user_session", "kp_remember_login"].forEach((key) =>
  localStorage.removeItem(key)
);

export const sessionStore = (): Storage => sessionStorage;
