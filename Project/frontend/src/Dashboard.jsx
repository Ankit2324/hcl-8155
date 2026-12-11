
import { useCallback, useEffect, useMemo, useState } from "react";
import "./Dashboard.css";
import ChatPanel from "./ChatPanel";

const API = "http://localhost:8080/api";

function getToken() {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("jwtToken") ||
    localStorage.getItem("accessToken") ||
    ""
  );
}

function normalizeStatus(status = "") {
  const value = String(status).toUpperCase().replace(/[\s-]+/g, "_");

  if (value === "IN_PROGRESS") return "IN_PROGRESS";
  if (value === "RESOLVED") return "RESOLVED";
  if (value === "REJECTED") return "REJECTED";
  return "PENDING";
}

function formatStatus(status) {
  return normalizeStatus(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Dashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [chatComplaint, setChatComplaint] = useState(null);

  const headers = useMemo(() => {
    const token = getToken();

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const fetchComplaints = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      setError("User information is missing. Please login again.");
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API}/complaints/user/${user.id}`,
        { headers }
      );

      if (!response.ok) {
        throw new Error("Unable to load your complaints.");
      }

      const data = await response.json();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [user?.id, headers]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!title.trim() || !description.trim()) {
      setError("Please enter both complaint title and description.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await fetch(`${API}/complaints`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Complaint submission failed.");
      }

      setTitle("");
      setDescription("");
      setCategory("General");
      setSuccess("Your complaint has been submitted successfully!");

      await fetchComplaints();
    } catch (err) {
      setError(err.message || "Unable to submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    return complaints.reduce(
      (result, complaint) => {
        const status = normalizeStatus(complaint.status);
        result.total += 1;
        result[status] += 1;
        return result;
      },
      {
        total: 0,
        PENDING: 0,
        IN_PROGRESS: 0,
        RESOLVED: 0,
        REJECTED: 0,
      }
    );
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    if (filter === "ALL") return complaints;

    return complaints.filter(
      (complaint) => normalizeStatus(complaint.status) === filter
    );
  }, [complaints, filter]);

  return (
    <div className="user-dashboard">
      <header className="user-header">
        <div className="user-brand">
          <div className="user-brand-icon">C</div>
          <div>
            <h1>Complaint Portal</h1>
            <p>Online Complaint Management System</p>
          </div>
        </div>

        <div className="user-header-right">
          <div className="user-welcome">
            <span>Welcome,</span>
            <strong>{user?.name || "User"}</strong>
          </div>
          <button className="user-logout-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="user-main">
        <section className="user-intro">
          <div>
            <span className="user-eyebrow">USER DASHBOARD</span>
            <h2>Your Complaints, Your Voice.</h2>
            <p>Submit complaints and track their progress in one place.</p>
          </div>

          <button
            className="refresh-btn"
            onClick={fetchComplaints}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </section>

        {error && <div className="dashboard-alert error-alert">{error}</div>}
        {success && (
          <div className="dashboard-alert success-alert">{success}</div>
        )}

        <section className="user-stats">
          <div className="user-stat-card total-stat">
            <span className="stat-icon">▤</span>
            <p>Total Complaints</p>
            <h2>{counts.total}</h2>
            <span>All submitted complaints</span>
          </div>

          <div className="user-stat-card pending-stat">
            <span className="stat-icon">◷</span>
            <p>Pending</p>
            <h2>{counts.PENDING}</h2>
            <span>Waiting for action</span>
          </div>

          <div className="user-stat-card progress-stat">
            <span className="stat-icon">↻</span>
            <p>In Progress</p>
            <h2>{counts.IN_PROGRESS}</h2>
            <span>Currently being handled</span>
          </div>

          <div className="user-stat-card resolved-stat">
            <span className="stat-icon">✓</span>
            <p>Resolved</p>
            <h2>{counts.RESOLVED}</h2>
            <span>Successfully completed</span>
          </div>
        </section>

        <section className="user-section">
          <div className="user-section-heading">
            <div>
              <h2>Submit a Complaint</h2>
              <p>Tell us about the issue you are facing.</p>
            </div>
          </div>

          <form className="complaint-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="complaint-title">Complaint Title</label>
              <input
                id="complaint-title"
                type="text"
                placeholder="Enter complaint title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="complaint-category">Category</label>
              <select
                id="complaint-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="General">General</option>
                <option value="Technical">Technical</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Service">Service</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-field description-field">
              <label htmlFor="complaint-description">Description</label>
              <textarea
                id="complaint-description"
                placeholder="Describe your complaint in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={5000}
                rows={5}
                required
              />
              <span className="character-count">
                {description.length}/5000 characters
              </span>
            </div>

            <button
              type="submit"
              className="submit-complaint-btn"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "+ Submit Complaint"}
            </button>
          </form>
        </section>

        <section className="user-section complaints-section">
          <div className="user-section-heading complaints-heading">
            <div>
              <h2>My Complaints</h2>
              <p>Track and manage your submitted complaints.</p>
            </div>

            <select
              className="complaint-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filter complaints"
            >
              <option value="ALL">All Complaints</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {loading ? (
            <div className="complaints-empty">Loading your complaints...</div>
          ) : filteredComplaints.length === 0 ? (
            <div className="complaints-empty">
              <div className="empty-icon">▤</div>
              <h3>No complaints found</h3>
              <p>
                {filter === "ALL"
                  ? "You have not submitted any complaints yet."
                  : "No complaints are available in this category."}
              </p>
            </div>
          ) : (
            <div className="complaint-list">
              {filteredComplaints.map((complaint) => {
                const status = normalizeStatus(complaint.status);

                return (
                  <article className="complaint-card" key={complaint.id}>
                    <div className="complaint-card-top">
                      <div>
                        <span className="complaint-number">
                          COMPLAINT #{complaint.id}
                        </span>
                        <h3>{complaint.title}</h3>
                      </div>

                      <span className={`status-badge status-${status.toLowerCase()}`}>
                        {formatStatus(status)}
                      </span>
                    </div>

                    <p className="complaint-description">
                      {complaint.description}
                    </p>

                    <div className="complaint-meta">
                      <span>
                        <strong>Category:</strong>{" "}
                        {complaint.category || "General"}
                      </span>
                      <span>
                        <strong>Submitted:</strong>{" "}
                        {formatDate(complaint.createdAt)}
                      </span>
                    </div>

                    {complaint.updatedAt && (
                      <p className="complaint-updated">
                        Last updated: {formatDate(complaint.updatedAt)}
                      </p>
                    )}

                    <div className="complaint-card-footer">
                      <span className="tracking-label">
                        Current status: {formatStatus(status)}
                      </span>

                      <button
                        className="chat-open-btn"
                        onClick={() => setChatComplaint(complaint)}
                      >
                        Open Chat
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="user-footer">
          Online Complaint Management System · User Portal
        </footer>
      </main>

      {chatComplaint && (
        <div
          className="user-chat-overlay"
          onClick={() => setChatComplaint(null)}
        >
          <div
            className="user-chat-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="user-chat-heading">
              <div>
                <h3>Complaint Chat</h3>
                <p>Complaint #{chatComplaint.id} · {chatComplaint.title}</p>
              </div>
              <button
                className="chat-close-btn"
                onClick={() => setChatComplaint(null)}
                aria-label="Close chat"
              >
                ×
              </button>
            </div>

            <ChatPanel
              complaintId={chatComplaint.id}
              user={user}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
