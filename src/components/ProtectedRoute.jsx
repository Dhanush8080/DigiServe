
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function ProtectedRoute({ children }) {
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

      if (active) setStatus("checking");

      const { data, error } = await supabase
        .from("business_members")
        .select("business_id, role")
        .eq("user_id", session.user.id)
        .eq("role", "owner")
        .limit(1);

      if (!active || currentCheck !== checkNumber) return;

      if (error) {
        console.error("Access verification failed:", error.message);
        setStatus("error");
        return;
      }

      if (!data || data.length === 0) {
        setStatus("no-access");
        return;
      }

      setStatus("allowed");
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
        console.error("Session verification failed:", error.message);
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
    return <p style={{ padding: "30px" }}>Checking access...</p>;
  }

  if (status === "denied") {
    return <Navigate to="/login" replace />;
  }

  if (status === "no-access") {
    return (
      <div style={{ padding: "30px" }}>
        <h2>Access denied</h2>
        <p>Your account does not have owner permissions.</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div style={{ padding: "30px" }}>
        <h2>Access verification failed</h2>
        <p>Please refresh the page or sign in again.</p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
