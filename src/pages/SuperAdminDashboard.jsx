import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import "./SuperAdminDashboard.css";

const emptyForm = {
  name: "",
  slug: "",
  category: "",
  owner_name: "",
  phone: "",
  address: "",
};

const emptyOwnerForm = {
  ownerName: "",
  ownerEmail: "",
};

function SuperAdminDashboard() {
  const [businesses, setBusinesses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [ownerForm, setOwnerForm] = useState(emptyOwnerForm);

  const [showForm, setShowForm] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  async function loadBusinesses() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("businesses")
      .select(
        "id, name, slug, category, owner_name, phone, address, status, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Business loading failed:", error.message);
      setError("Unable to load businesses. Check your database policies.");
    } else {
      setBusinesses(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadBusinesses();
  }, []);

  function handleNameChange(value) {
    const slug = value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    setForm((current) => ({
      ...current,
      name: value,
      slug,
    }));
  }

  async function handleCreateBusiness(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();

    if (!name || !slug || !form.category.trim()) {
      setError("Enter the business name, URL slug and category.");
      return;
    }

    setSaving(true);

    const { data, error } = await supabase
      .from("businesses")
      .insert({
        name,
        slug,
        category: form.category.trim(),
        owner_name: form.owner_name.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        status: "active",
      })
      .select()
      .single();

    setSaving(false);

    if (error) {
      console.error("Business creation failed:", error.message);

      if (error.code === "23505") {
        setError("This business URL slug already exists.");
      } else {
        setError("Unable to create business. Please check the details.");
      }

      return;
    }

    setBusinesses((current) => [data, ...current]);
    setForm(emptyForm);
    setShowForm(false);
    setSuccess("Business created successfully. Assign its owner next.");
  }

  async function handleStatusChange(business) {
    setError("");
    setSuccess("");

    const nextStatus =
      business.status === "active" ? "inactive" : "active";

    const { error } = await supabase
      .from("businesses")
      .update({ status: nextStatus })
      .eq("id", business.id);

    if (error) {
      setError("Unable to update business status.");
      return;
    }

    setBusinesses((current) =>
      current.map((item) =>
        item.id === business.id
          ? { ...item, status: nextStatus }
          : item
      )
    );

    setSuccess(`${business.name} is now ${nextStatus}.`);
  }

  function openOwnerForm(business) {
    setSelectedBusiness(business);

    setOwnerForm({
      ownerName: business.owner_name || "",
      ownerEmail: "",
    });

    setError("");
    setSuccess("");
  }

  function closeOwnerForm() {
    if (assigning) return;

    setSelectedBusiness(null);
    setOwnerForm(emptyOwnerForm);
  }

  async function handleAssignOwner(event) {
    event.preventDefault();

    if (!selectedBusiness) return;

    setError("");
    setSuccess("");

    const ownerName = ownerForm.ownerName.trim();
    const ownerEmail = ownerForm.ownerEmail.trim().toLowerCase();

    if (ownerName.length < 2) {
      setError("Enter a valid owner name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
      setError("Enter a valid owner email address.");
      return;
    }

    setAssigning(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      console.log("Logged-in user:", session?.user?.id);
      console.log("Session exists:", Boolean(session?.access_token));

      const { data, error: functionError } =
        await supabase.functions.invoke("assign-business-owner", {
          body: {
            businessId: selectedBusiness.id,
            ownerName,
            ownerEmail,
          },
        });

      if (functionError) {
        let message = functionError.message || "Owner assignment failed.";

        if (functionError.context instanceof Response) {
          try {
            const result = await functionError.context.clone().json();
            message = result.error || message;
          } catch {
            message = "Unable to read the server error response.";
          }
        }

        throw new Error(message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Owner assignment failed.");
      }

      // Update the display name after the server confirms assignment.
      const { error: updateError } = await supabase
        .from("businesses")
        .update({ owner_name: ownerName })
        .eq("id", selectedBusiness.id);

      setBusinesses((current) =>
        current.map((business) =>
          business.id === selectedBusiness.id
            ? { ...business, owner_name: ownerName }
            : business
        )
      );

      setSelectedBusiness(null);
      setOwnerForm(emptyOwnerForm);

      if (updateError) {
        console.error("Owner name update failed:", updateError.message);
        setSuccess(
          `Owner account assigned to ${selectedBusiness.name}. The displayed owner name needs a database update.`
        );
      } else {
        setSuccess(
          `Owner assigned to ${selectedBusiness.name}. Invitation sent to ${ownerEmail}.`
        );
      }
    } catch (error) {
      console.error("Owner assignment failed:", error);
      setError(error.message || "Unable to assign the owner.");
    } finally {
      setAssigning(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/super-admin/login", { replace: true });
  }

  return (
    <div className="super-admin-page">
      <aside className="super-sidebar">
        <div className="super-brand">
          <span className="super-brand-icon">D</span>
          <span>DigiServe</span>
        </div>

        <div className="super-sidebar-label">PLATFORM</div>

        <div className="super-nav-item active">
          <span>▦</span>
          Business Management
        </div>

        <div className="super-sidebar-bottom">
          <button onClick={handleLogout}>Sign Out</button>
        </div>
      </aside>

      <main className="super-main">
        <header className="super-header">
          <div>
            <span className="super-eyebrow">DIGISERVE PLATFORM</span>
            <h1>Super Admin</h1>
            <p>Manage businesses registered on DigiServe.</p>
          </div>

          <button
            className="super-primary-button"
            onClick={() => {
              setShowForm((current) => !current);
              setError("");
              setSuccess("");
            }}
          >
            {showForm ? "Close Form" : "+ Add Business"}
          </button>
        </header>

        {error && (
          <div className="super-message error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="super-message success" role="status">
            {success}
          </div>
        )}

        <section className="super-stats">
          <div className="super-stat-card">
            <span>Total Businesses</span>
            <strong>{businesses.length}</strong>
          </div>

          <div className="super-stat-card">
            <span>Active Businesses</span>
            <strong>
              {businesses.filter((item) => item.status === "active").length}
            </strong>
          </div>

          <div className="super-stat-card">
            <span>Inactive Businesses</span>
            <strong>
              {businesses.filter((item) => item.status !== "active").length}
            </strong>
          </div>
        </section>

        {showForm && (
          <section className="super-panel">
            <div className="super-panel-heading">
              <h2>Register a Business</h2>
              <p>Create a business record and assign its owner.</p>
            </div>

            <form className="super-form" onSubmit={handleCreateBusiness}>
              <label>
                Business Name *
                <input
                  value={form.name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  placeholder="Example: Green Leaf Cafe"
                  required
                />
              </label>

              <label>
                Business URL Slug *
                <input
                  value={form.slug}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      slug: event.target.value
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9-]+/g, "-"),
                    }))
                  }
                  placeholder="green-leaf-cafe"
                  required
                />
              </label>

              <label>
                Business Category *
                <input
                  value={form.category}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  placeholder="Cafe, Restaurant, Retail..."
                  required
                />
              </label>

              <label>
                Owner Name
                <input
                  value={form.owner_name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      owner_name: event.target.value,
                    }))
                  }
                  placeholder="Business owner"
                />
              </label>

              <label>
                Contact Number
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                  placeholder="Contact number"
                />
              </label>

              <label>
                Business Address
                <textarea
                  value={form.address}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      address: event.target.value,
                    }))
                  }
                  placeholder="Business address"
                  rows={3}
                />
              </label>

              <div className="super-form-actions">
                <button
                  type="button"
                  className="super-secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="super-primary-button"
                  disabled={saving}
                >
                  {saving ? "Creating..." : "Create Business"}
                </button>
              </div>
            </form>
          </section>
        )}

        {selectedBusiness && (
          <section className="super-panel">
            <div className="super-panel-heading">
              <h2>Assign Business Owner</h2>
              <p>
                Business: <strong>{selectedBusiness.name}</strong>
              </p>
            </div>

            <form className="super-form" onSubmit={handleAssignOwner}>
              <label>
                Owner Full Name *
                <input
                  value={ownerForm.ownerName}
                  onChange={(event) =>
                    setOwnerForm((current) => ({
                      ...current,
                      ownerName: event.target.value,
                    }))
                  }
                  placeholder="Enter owner's full name"
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>

              <label>
                Owner Email Address *
                <input
                  type="email"
                  value={ownerForm.ownerEmail}
                  onChange={(event) =>
                    setOwnerForm((current) => ({
                      ...current,
                      ownerEmail: event.target.value,
                    }))
                  }
                  placeholder="owner@example.com"
                  required
                />
              </label>

              <p>
                Supabase will send an invitation email. The owner must
                complete the invitation before signing in.
              </p>

              <div className="super-form-actions">
                <button
                  type="button"
                  className="super-secondary-button"
                  onClick={closeOwnerForm}
                  disabled={assigning}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="super-primary-button"
                  disabled={assigning}
                >
                  {assigning ? "Assigning..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="super-panel">
          <div className="super-panel-heading">
            <h2>Registered Businesses</h2>
            <p>View businesses and manage their owners and status.</p>
          </div>

          {loading ? (
            <p className="super-empty">Loading businesses...</p>
          ) : businesses.length === 0 ? (
            <p className="super-empty">No businesses registered yet.</p>
          ) : (
            <div className="super-table-wrap">
              <table className="super-table">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Category</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {businesses.map((business) => (
                    <tr key={business.id}>
                      <td>
                        <strong>{business.name}</strong>
                        <small>/{business.slug}</small>
                      </td>

                      <td>{business.category || "Not set"}</td>

                      <td>{business.owner_name || "Not assigned"}</td>

                      <td>
                        <span
                          className={`super-status ${
                            business.status === "active"
                              ? "is-active"
                              : "is-inactive"
                          }`}
                        >
                          {business.status}
                        </span>
                      </td>

                      <td>
                        <div className="super-form-actions">
                          <button
                            className="super-action-button"
                            onClick={() => openOwnerForm(business)}
                            disabled={business.status !== "active"}
                          >
                            Assign Owner
                          </button>

                          <button
                            className="super-action-button"
                            onClick={() => handleStatusChange(business)}
                          >
                            {business.status === "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default SuperAdminDashboard;