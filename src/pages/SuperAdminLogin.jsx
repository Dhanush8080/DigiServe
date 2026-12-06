
import "../pages/AdminLogin.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function SuperAdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError || !data.session) {
        setError("Invalid email or password.");
        return;
      }

      const { data: admin, error: adminError } =
        await supabase
          .from("platform_admins")
          .select("user_id")
          .eq("user_id", data.user.id)
          .eq("is_active", true)
          .maybeSingle();

      if (adminError || !admin) {
        await supabase.auth.signOut();
        setError("Access denied. Super Admin permissions are required.");
        return;
      }

      navigate("/super-admin", { replace: true });
    } catch (err) {
      console.error("Super Admin login failed:", err);
      setError("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleLogin}>
        <h1>DigiServe</h1>
        <p>Platform Super Admin Login</p>

        <label htmlFor="super-admin-email">Email address</label>
        <input
          id="super-admin-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="super-admin-password">Password</label>
        <input
          id="super-admin-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />

        {error && (
          <p className="login-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? "Verifying..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default SuperAdminLogin;
