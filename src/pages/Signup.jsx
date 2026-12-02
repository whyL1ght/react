import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../context/I18nContext";
import { validateEmail, validatePassword } from "../utils/validation";
import Alert from "../components/Alert";

export default function Signup() {
  const { user, signup, configError } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [values, setValues] = useState({ email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const found = {};
    const emailProblem = validateEmail(values.email);
    const passwordProblem = validatePassword(values.password);
    if (emailProblem) found.email = emailProblem;
    if (passwordProblem) found.password = passwordProblem;
    if (values.confirm !== values.password) found.confirm = "v.passwordMismatch";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await signup(values.email, values.password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message); // a translation key
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form card" onSubmit={handleSubmit} noValidate>
      <h1>{t("signup.title")}</h1>
      <Alert type="error" message={configError || error} />

      <label>
        {t("login.email")}
        <input
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          autoComplete="email"
        />
        {errors.email && <span className="field-error">{t(errors.email)}</span>}
      </label>

      <label>
        {t("login.password")}
        <input
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          autoComplete="new-password"
        />
        <small>{t("signup.hint")}</small>
        {errors.password && (
          <span className="field-error">{t(errors.password)}</span>
        )}
      </label>

      <label>
        {t("signup.confirm")}
        <input
          name="confirm"
          type="password"
          value={values.confirm}
          onChange={handleChange}
          autoComplete="new-password"
        />
        {errors.confirm && (
          <span className="field-error">{t(errors.confirm)}</span>
        )}
      </label>

      <button className="btn" type="submit" disabled={submitting}>
        {submitting ? t("signup.submitting") : t("signup.submit")}
      </button>
      <p>
        {t("signup.haveAccount")} <Link to="/login">{t("nav.login")}</Link>
      </p>
    </form>
  );
}
