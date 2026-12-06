
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function SuperAdminProtectedRoute({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    let active = true;
    let checkNumber = 0;

    async function checkAccess(session) {
      const currentCheck = ++checkNumber;

      if (!session?.user) {
        if (active) setStatus("denied");
        return;
      }

      setStatus("checking");

      const { data, error } = await supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", session.user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (!active || currentCheck !== checkNumber) return;

      if (error) {
        console.error("Super Admin verification failed:", error.message);
        setStatus("error");
        return;
      }

      setStatus(data ? "allowed" : "no-access");
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        event === "SIGNED_IN" ||
        event === "SIGNED_OUT" ||
        event === "TOKEN_REFRESHED" ||
        event === "USER_UPDATED"
      ) {
        setTimeout(() => {
          if (active) checkAccess(session);
        }, 0);
      }
    });

    async function initialize() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setStatus("error");
        return;
      }

      await checkAccess(data.session);
    }

    initialize();

    return () => {
      active = false;
      checkNumber++;
      subscription.unsubscribe();
    };
  }, []);

  if (status === "checking") {
    return <p style={{ padding: "30px" }}>Verifying Super Admin access...</p>;
  }

  if (status === "denied") {
    return <Navigate to="/super-admin/login" replace />;
  }

  if (status === "no-access") {
    return <Navigate to="/super-admin/login" replace />;
  }

  if (status === "error") {
    return <p style={{ padding: "30px" }}>Access verification failed. Please refresh.</p>;
  }

  return children;
}

export default SuperAdminProtectedRoute;
