
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

function ProtectedRoute({ children }) {
  const [status, setStatus] = useState("checking");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkMembership(userId) {
      const { data, error } = await supabase
        .from("business_members")
        .select("business_id, role")
        .eq("user_id", userId)
        .limit(1);

      if (!active) return;

      if (error) {
        setErrorMessage(error.message);
        setStatus("error");
        return;
      }

      if (!data || data.length === 0) {
        setStatus("no-membership");
        return;
      }

      setStatus("allowed");
    }

    async function initialize() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setErrorMessage(error.message);
        setStatus("error");
        return;
      }

      if (!data.session) {
        setStatus("denied");
        return;
      }

      await checkMembership(data.session.user.id);
    }

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setStatus("denied");
      }

      if (event === "SIGNED_IN" && session?.user) {
        setStatus("checking");

        setTimeout(() => {
          if (active) {
            checkMembership(session.user.id);
          }
        }, 0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (status === "checking") {
    return <p style={{ padding: "30px" }}>Checking access...</p>;
  }

  if (status === "denied") {
    return <Navigate to="/login" replace />;
  }

  if (status === "no-membership") {
    return (
      <div style={{ padding: "30px" }}>
        <h2>No business access found</h2>
        <p>Your account does not have a business membership.</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div style={{ padding: "30px" }}>
        <h2>Access verification failed</h2>
        <p>{errorMessage}</p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
