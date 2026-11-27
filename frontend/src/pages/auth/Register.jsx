import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { useLanguage } from "../../context/useLanguage";
import AuthShell, {
  AuthField,
  AuthInput,
} from "../../components/auth/AuthShell";
import GoogleLoginButton from "../../components/auth/GoogleLoginButton";
import OtpVerification from "../../components/auth/OtpVerification";
import { validateRealEmail } from "../../utils/emailValidation";

export default function Register() {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    password_confirmation: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // OTP Verification state
  const [step, setStep] = useState("form"); // "form" | "otp"
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");

  const { register, verifyOtp, resendOtp, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    const emailCheck = validateRealEmail(form.email);
    if (!emailCheck.isValid) {
      setErrors({ email: [emailCheck.error] });
      return;
    }

    if (form.password !== form.password_confirmation) {
      setErrors({
        password_confirmation: [
          t("auth_passwords_mismatch", "Passwords do not match"),
        ],
      });
      return;
    }

    setLoading(true);
    try {
      const res = await register(form);
      if (res?.requires_verification) {
        setStep("otp");
      } else {
        navigate("/");
      }
    } catch (err) {
      setErrors(
        err.response?.data?.errors || {
          general: [
            err.response?.data?.message ||
              t("auth_register_failed", "Registration failed"),
          ],
        },
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (code) => {
    setOtpLoading(true);
    setOtpError("");
    try {
      await verifyOtp(form.email, code);
      navigate("/");
    } catch (err) {
      setOtpError(
        err.response?.data?.errors?.otp?.[0] ||
        err.response?.data?.message ||
        t("otp_invalid_or_expired", "The verification code is incorrect or expired.")
      );
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    await resendOtp(form.email);
  };

  const handleGoogleSuccess = async (credential) => {
    setErrors({});
    await loginWithGoogle(credential);
    navigate("/");
  };

  return (
    <AuthShell
      title={
        step === "otp"
          ? t("auth_register_otp_title", "Confirm your email")
          : t("auth_register_title", "Create an account")
      }
      description={
        step === "otp"
          ? t(
              "auth_register_otp_desc",
              "Enter the 6-digit code sent to your email to activate your account.",
            )
          : t(
              "auth_register_desc",
              "Sign up to start shopping and track your orders.",
            )
      }
    >
      {step === "otp" ? (
        <OtpVerification
          email={form.email}
          onVerified={handleVerifyOtp}
          onBack={() => {
            setStep("form");
            setOtpError("");
          }}
          onResend={handleResendOtp}
          loading={otpLoading}
          error={otpError}
          setError={setOtpError}
        />
      ) : (
        <>
          <form onSubmit={handleSubmit} className="space-y-4">
            <AuthField
              label={t("checkout_full_name", "Full name")}
              error={errors.name}
            >
              <AuthInput
                icon={User}
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("contact_field_name", "Your name")}
                autoComplete="name"
                required
              />
            </AuthField>

            <AuthField
              label={t("auth_field_email", "Email")}
              error={errors.email}
            >
              <AuthInput
                icon={Mail}
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </AuthField>

            <AuthField
              label={t("auth_field_password", "Password")}
              error={errors.password}
            >
              <AuthInput
                icon={Lock}
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={t(
                  "auth_password_min_placeholder",
                  "At least 8 characters",
                )}
                autoComplete="new-password"
                required
              />
            </AuthField>

            <AuthField
              label={t("auth_field_confirm_password", "Confirm password")}
              error={errors.password_confirmation}
            >
              <AuthInput
                icon={Lock}
                type="password"
                name="password_confirmation"
                value={form.password_confirmation}
                onChange={handleChange}
                placeholder={t(
                  "auth_password_repeat_placeholder",
                  "Repeat your password",
                )}
                autoComplete="new-password"
                required
              />
            </AuthField>

            {errors.general && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-clay-tint border border-clay/20 text-clay-deep text-[13px] leading-relaxed">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-clay" />
                <span>{errors.general[0]}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-moss hover:bg-moss-deep active:scale-[0.99] text-white font-medium text-[14px] shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{t("auth_creating_account", "Creating account…")}</span>
                </>
              ) : (
                t("auth_create_account_btn", "Create account")
              )}
            </button>
          </form>

          <div className="relative my-5 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-hairline" />
            </div>
            <div className="relative flex justify-center text-[12px] uppercase">
              <span className="bg-surface px-2.5 text-stone tracking-wider font-medium">
                {t("auth_or_continue", "or continue with")}
              </span>
            </div>
          </div>

          <GoogleLoginButton
            text="signup_with"
            label={t("auth_google_signup", "Sign up with Google")}
            onSuccess={handleGoogleSuccess}
            onError={(msg) => setErrors({ general: [msg] })}
          />

          <p className="mt-6 text-center text-[13px] text-stone">
            {t("auth_have_account", "Already have an account?")}{" "}
            <Link
              to="/login"
              className="text-moss font-medium hover:text-moss-deep transition-colors"
            >
              {t("nav_signin", "Sign in")}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}