import { useEffect, useState } from "react";
import { FiX, FiEye, FiEyeOff } from "react-icons/fi";
import { useAuth } from "../../contexts/AuthContext";
import "./AuthModal.css";

const AuthModal = () => {
  const {
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    loading,
    error,
    clearError,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (authModalOpen) {
      document.body.style.overflow = "hidden";
      setLocalError("");
      clearError();
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [authModalOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && authModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const isRegister = authModalMode === "register";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    clearError();

    if (!email.trim() || !password) {
      setLocalError("Please enter your email and password.");
      return;
    }

    if (isRegister) {
      if (!name.trim()) {
        setLocalError("Please enter your full name.");
        return;
      }
      if (!phone.trim() || phone.trim().length < 10) {
        setLocalError("Please enter a valid 10-digit phone number.");
        return;
      }
      if (password.length < 6) {
        setLocalError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setLocalError("Passwords do not match.");
        return;
      }

      const res = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      if (res?.success) {
        closeAuthModal();
      }
    } else {
      const res = await login({ email: email.trim(), password });
      if (res?.success) {
        closeAuthModal();
      }
    }
  };

  const displayError = localError || error;

  return (
    <div
      className="hm-auth-backdrop"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-label={isRegister ? "Become a Groomup Member" : "Sign in"}
    >
      <div className="hm-auth-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="hm-auth-close"
          onClick={closeAuthModal}
          aria-label="Close dialog"
        >
          <FiX />
        </button>

        <div className="hm-auth-brand">GROOMUP</div>
        <h2 className="hm-auth-title">
          {isRegister ? "BECOME A GROOMUP MEMBER" : "SIGN IN"}
        </h2>
        <p className="hm-auth-subtitle">
          Become a member — enjoy 10% off your first order, free shipping above Rs. 999, and faster checkout.
        </p>

        {/* Mode Switcher */}
        <div className="hm-auth-tabs">
          <button
            type="button"
            className={!isRegister ? "active" : ""}
            onClick={() => {
              setLocalError("");
              clearError();
              openAuthModal("signin");
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={isRegister ? "active" : ""}
            onClick={() => {
              setLocalError("");
              clearError();
              openAuthModal("register");
            }}
          >
            Become a member
          </button>
        </div>

        {displayError && (
          <div className="hm-auth-error" role="alert">
            {displayError}
          </div>
        )}

        <form className="hm-auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="hm-auth-field">
                <label htmlFor="hm-auth-name">FULL NAME *</label>
                <input
                  id="hm-auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>

              <div className="hm-auth-field">
                <label htmlFor="hm-auth-phone">MOBILE NUMBER *</label>
                <input
                  id="hm-auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                />
              </div>
            </>
          )}

          <div className="hm-auth-field">
            <label htmlFor="hm-auth-email">EMAIL *</label>
            <input
              id="hm-auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              autoFocus
            />
          </div>

          <div className="hm-auth-field">
            <label htmlFor="hm-auth-password">PASSWORD *</label>
            <div className="hm-auth-pw-wrap">
              <input
                id="hm-auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
              <button
                type="button"
                className="hm-auth-pw-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="hm-auth-field">
              <label htmlFor="hm-auth-confirm">CONFIRM PASSWORD *</label>
              <input
                id="hm-auth-confirm"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                required
              />
            </div>
          )}

          {isRegister && (
            <label className="hm-auth-checkbox">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              <span>
                Yes, email me offers, style updates, and Groomup Membership perks.
              </span>
            </label>
          )}

          <button
            type="submit"
            className="hm-auth-submit"
            disabled={loading}
          >
            {loading
              ? "PLEASE WAIT..."
              : isRegister
              ? "BECOME A MEMBER"
              : "SIGN IN"}
          </button>
        </form>

        <div className="hm-auth-footer-switch">
          {isRegister ? (
            <>
              Already a member?{" "}
              <button
                type="button"
                onClick={() => {
                  setLocalError("");
                  clearError();
                  openAuthModal("signin");
                }}
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New to Groomup?{" "}
              <button
                type="button"
                onClick={() => {
                  setLocalError("");
                  clearError();
                  openAuthModal("register");
                }}
              >
                Become a member
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
