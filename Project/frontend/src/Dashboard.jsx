
import { useCallback, useEffect, useState } from "react";
import "./Dashboard.css";
import ChatPanel from "./ChatPanel";

const API = "http://localhost:8080/api";

function Dashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("All");

  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("jwtToken") ||
    localStorage.getItem("accessToken");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const fetchComplaints = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API}/complaints/user/${user.id}`,
        { headers }
      );

      if (!response.ok) {
        throw new Error("Unable to fetch complaints.");
      }

      const data = await response.json();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const submitComplaint = async (e) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      setError("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/complaints?userId=${user.id}`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            category,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Complaint submission failed.");
      }

      setTitle("");
      setDescription("");
      setCategory("General");
      setSuccess("Your complaint has been submitted successfully!");

      await fetchComplaints();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredComplaints =
    filter === "All"
      ? complaints
      : complaints.filter(
          (complaint) =>
            (complaint.status || "").toLowerCase() ===
            filter.toLowerCase()
        );

  const getStatusClass = (status) => {
    const value = (status || "").toLowerCase();

    if (value.includes("resolve")) return "resolved";
    if (value.includes("progress")) return "progress";
    if (value.includes("reject")) return "rejected";

    return "pending";
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(
      (c) => (c.status || "").toLowerCase() === "pending"
    ).length,
    progress: complaints.filter(
      (c) => (c.status || "").toLowerCase().includes("progress")
    ).length,
    resolved: complaints.filter(
      (c) => (c.status || "").toLowerCase().includes("resolv")
    ).length,
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h2>Resolve</h2>
          <span>Complaint Management System</span>
        </div>

        <div className="dashboard-user">
          <div className="user-avatar">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{user?.name || "User"}</strong>
            <small>{user?.email || ""}</small>
          </div>

          <button className="logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <h1>Welcome, {user?.name || "User"} 👋</h1>
            <p>
              Submit complaints, track their progress and communicate
              with the support team.
            </p>
          </div>

          <button onClick={fetchComplaints} className="refresh-btn">
            ↻ Refresh
          </button>
        </section>

        <section className="dashboard-stats">
          <div className="stat-card">
            <span>Total Complaints</span>
            <h2>{stats.total}</h2>
            <small>All submitted complaints</small>
          </div>

          <div className="stat-card">
            <span>Pending</span>
            <h2>{stats.pending}</h2>
            <small>Waiting for action</small>
          </div>

          <div className="stat-card">
            <span>In Progress</span>
            <h2>{stats.progress}</h2>
            <small>Currently being handled</small>
          </div>

          <div className="stat-card">
            <span>Resolved</span>
            <h2>{stats.resolved}</h2>
            <small>Successfully completed</small>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Submit a Complaint</h2>
              <p>Tell us about the issue you are facing.</p>
            </div>
          </div>

          <form className="complaint-form" onSubmit={submitComplaint}>
            <label>Complaint Title</label>
            <input
              type="text"
              placeholder="Enter complaint title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={150}
              required
            />

            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="General">General</option>
              <option value="Technical">Technical</option>
              <option value="Infrastructure">Infrastructure</option>
              <option value="Service">Service</option>
              <option value="Billing">Billing</option>
              <option value="Other">Other</option>
            </select>

            <label>Description</label>
            <textarea
              placeholder="Describe your complaint in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              maxLength={5000}
              required
            />

            <div className="form-footer">
              <small>{description.length}/5000 characters</small>
              <button type="submit" disabled={submitting}>
                {submitting ? "Submitting..." : "Submit Complaint"}
              </button>
            </div>
          </form>

          {error && <p className="dashboard-error">{error}</p>}
          {success && <p className="dashboard-success">{success}</p>}
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>My Complaints</h2>
              <p>Track and manage your submitted complaints.</p>
            </div>

            <select
              className="complaint-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Complaints</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading complaints...</div>
          ) : filteredComplaints.length === 0 ? (
            <div className="dashboard-empty">
              <h3>No complaints found</h3>
              <p>Your complaints will appear here after submission.</p>
            </div>
          ) : (
            <div className="complaint-list">
              {filteredComplaints.map((complaint) => (
                <article className="complaint-card" key={complaint.id}>
                  <div className="complaint-card-top">
                    <div>
                      <span className="complaint-id">
                        Complaint #{complaint.id}
                      </span>
                      <h3>{complaint.title}</h3>
                    </div>

                    <span
                      className={`status-badge ${getStatusClass(
                        complaint.status
                      )}`}
                    >
                      {complaint.status || "Pending"}
                    </span>
                  </div>

                  <p className="complaint-description">
                    {complaint.description}
                  </p>

                  <div className="complaint-meta">
                    <span>Category: {complaint.category || "General"}</span>
                    <span>
                      Submitted: {formatDate(complaint.createdAt)}
                    </span>
                  </div>

                  <div className="complaint-timeline">
                    <div className="timeline-step active">
                      <span>1</span>
                      <small>Submitted</small>
                    </div>

                    <div
                      className={`timeline-step ${
                        complaint.status !== "Pending" ? "active" : ""
                      }`}
                    >
                      <span>2</span>
                      <small>Processing</small>
                    </div>

                    <div
                      className={`timeline-step ${
                        getStatusClass(complaint.status) === "resolved"
                          ? "active"
                          : ""
                      }`}
                    >
                      <span>3</span>
                      <small>Resolved</small>
                    </div>
                  </div>

                  <ChatPanel complaintId={complaint.id} user={user} />
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
