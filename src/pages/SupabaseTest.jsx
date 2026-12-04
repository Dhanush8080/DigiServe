
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");
  const [business, setBusiness] = useState(null);

  useEffect(() => {
    async function testConnection() {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        setStatus("Not logged in. Please sign in first.");
        return;
      }

      const { data, error } = await supabase
        .from("businesses")
        .select("id, name")
        .single();

      if (error) {
        setStatus(`Database error: ${error.message}`);
        return;
      }

      setBusiness(data);
      setStatus("Supabase connection successful.");
    }

    testConnection();
  }, []);

  return (
    <div style={{ padding: "30px", fontFamily: "Arial" }}>
      <h1>Supabase Connection Test</h1>
      <p>{status}</p>

      {business && (
        <div>
          <h2>{business.name}</h2>
          <p>Business ID: {business.id}</p>
        </div>
      )}
    </div>
  );
}

export default SupabaseTest;
