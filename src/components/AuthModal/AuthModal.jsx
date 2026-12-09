import { useEffect, useState } from "react";
import { FiX, FiEye, FiEyeOff } from "react-icons/fi";
import { useAuth } from "../../contexts/AuthContext";
import { authService } from "../../services/api";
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

  // OTP State
  const [otpChannel, setOtpChannel] = useState("EMAIL");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpStatus, setOtpStatus] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (authModalOpen) {
      document.body.style.overflow = "hidden";
      setLocalError("");
      setOtpStatus("");
      clearError();
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [authModalOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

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

  const getOtpTarget = () =>
    otpChannel === "EMAIL" ? email.trim().toLowerCase() : phone.trim();

  const validateRegisterInputs = () => {
    if (!name.trim()) return "Please enter your full name.";
    if (!phone.trim() || phone.trim().length < 10) return "Please enter a valid 10-digit phone number.";
    if (!email.trim()) return "Please enter your email address.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    if (password !== confirmPassword) return "Passwords do not match.";
    return null;
  };

  const handleSendOtp = async () => {
    setLocalError("");
    setOtpStatus("");
    clearError();

    const validationErr = validateRegisterInputs();
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }

    try {
      setOtpSending(true);
      const res = await authService.sendRegistrationOtp(getOtpTarget(), otpChannel);
      setOtpSent(true);
      setResendCooldown(res?.resendAfterSeconds || 60);
      setOtpStatus(
        `6-digit code sent to ${res?.maskedTarget || getOtpTarget()}.`
      );
    } catch (err) {
      const msg = String(err?.message || '');
      const status = err?.status;
      // If the live backend has not been redeployed with /api/auth/otp/send yet,
      // fall back to direct registration so live users are never blocked.
      if (status === 404 || (status === 500 && /unexpected error/i.test(msg))) {
        const regRes = await register({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        if (regRes?.success) {
          closeAuthModal();
        }
        return;
      }
      setLocalError(msg || "Failed to send OTP. Please try again.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");
    clearError();

    if (!email.trim() || !password) {
      setLocalError("Please enter your email and password.");
      return;
    }

    if (isRegister) {
      const validationErr = validateRegisterInputs();
      if (validationErr) {
        setLocalError(validationErr);
        return;
      }

      if (!otpSent) {
        await handleSendOtp();
        return;
      }

      if (!/^[0-9]{6}$/.test(otpCode.trim())) {
        setLocalError("Please enter the 6-digit verification code.");
        return;
      }

      try {
        setOtpSending(true);
        const verifyRes = await authService.verifyRegistrationOtp(
          getOtpTarget(),
          otpChannel,
          otpCode.trim()
        );
        if (!verifyRes?.verified || !verifyRes?.verificationToken) {
          setLocalError("OTP verification failed. Please try again.");
          return;
        }

        const res = await register({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          verificationToken: verifyRes.verificationToken,
        });
        if (res?.success) {
          closeAuthModal();
        }
      } catch (err) {
        setLocalError(err?.message || "Invalid or expired OTP.");
      } finally {
        setOtpSending(false);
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
              setOtpSent(false);
              setOtpCode("");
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

        {otpStatus && !displayError && (
          <div className="hm-auth-success" role="status">
            {otpStatus}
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
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (otpChannel === "PHONE") setOtpSent(false);
                  }}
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
              onChange={(e) => {
                setEmail(e.target.value);
                if (otpChannel === "EMAIL") setOtpSent(false);
              }}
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
                placeholder={isRegister ? "Minimum 8 characters" : "Enter password"}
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
            <>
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

              {/* OTP Channel Selector */}
              <div className="hm-auth-field">
                <label>VERIFY ACCOUNT VIA *</label>
                <div className="hm-otp-channels">
                  <button
                    type="button"
                    className={otpChannel === "EMAIL" ? "active" : ""}
                    onClick={() => {
                      setOtpChannel("EMAIL");
                      setOtpSent(false);
                      setOtpCode("");
                    }}
                  >
                    Email OTP
                  </button>
                  <button
                    type="button"
                    className={otpChannel === "PHONE" ? "active" : ""}
                    onClick={() => {
                      setOtpChannel("PHONE");
                      setOtpSent(false);
                      setOtpCode("");
                    }}
                  >
                    Phone OTP
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="hm-auth-field">
                  <div className="hm-otp-label-row">
                    <label htmlFor="hm-auth-otp">ENTER 6-DIGIT OTP *</label>
                    <button
                      type="button"
                      className="hm-otp-resend"
                      disabled={resendCooldown > 0 || otpSending}
                      onClick={handleSendOtp}
                    >
                      {resendCooldown > 0
                        ? `Resend in ${resendCooldown}s`
                        : "Resend OTP"}
                    </button>
                  </div>
                  <input
                    id="hm-auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••••"
                    required
                  />
                </div>
              )}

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
            </>
          )}

          <button
            type="submit"
            className="hm-auth-submit"
            disabled={loading || otpSending}
          >
            {loading || otpSending
              ? "PLEASE WAIT..."
              : isRegister
              ? otpSent
                ? "VERIFY OTP & BECOME A MEMBER"
                : "SEND VERIFICATION OTP"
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
                  setOtpSent(false);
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
