
import { useCallback, useEffect, useMemo, useState } from "react";
import "./AdminDashboard.css";
import ChatPanel from "./ChatPanel";
import AdminNotifications from "./AdminNotifications";

const API = "http://localhost:8080/api";

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "REJECTED", label: "Rejected" },
];

function normalizeStatus(status) {
  const value = String(status || "PENDING")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  return STATUS_OPTIONS.some((option) => option.value === value)
    ? value
    : "PENDING";
}

function getStatusLabel(status) {
  const normalized = normalizeStatus(status);
  return (
    STATUS_OPTIONS.find((option) => option.value === normalized)?.label ||
    normalized
  );
}

function AdminDashboard({ user, onLogout }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [chatComplaint, setChatComplaint] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("jwtToken") ||
    localStorage.getItem("accessToken");

  const headers = useMemo(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const fetchComplaints = useCallback(async () => {
    setLoading(true);

    try {
      setError("");

      const response = await fetch(`${API}/complaints`, {
        headers,
      });

      if (!response.ok) {
        throw new Error("Unable to load complaints. Check admin access.");
      }

      const data = await response.json();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const updateStatus = async (complaint, status) => {
    setUpdatingId(complaint.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/complaints/${complaint.id}/status?status=${encodeURIComponent(status)}`,
        {
          method: "PUT",
          headers,
        }
      );

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Unable to update complaint status.");
      }

      const updatedComplaint = {
        ...complaint,
        status,
      };

      setComplaints((previous) =>
        previous.map((item) =>
          item.id === complaint.id ? updatedComplaint : item
        )
      );

      if (selectedComplaint?.id === complaint.id) {
        setSelectedComplaint(updatedComplaint);
      }

      setSuccess(
        `Complaint #${complaint.id} updated to ${getStatusLabel(status)}.`
      );

      await fetchComplaints();
    } catch (err) {
      setError(err.message || "Status update failed.");
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = useMemo(
    () => ({
      total: complaints.length,
      pending: complaints.filter(
        (c) => normalizeStatus(c.status) === "PENDING"
      ).length,
      progress: complaints.filter(
        (c) => normalizeStatus(c.status) === "IN_PROGRESS"
      ).length,
      resolved: complaints.filter(
        (c) => normalizeStatus(c.status) === "RESOLVED"
      ).length,
    }),
    [complaints]
  );

  const filteredComplaints = useMemo(() => {
    return complaints.filter((complaint) => {
      const complaintStatus = normalizeStatus(complaint.status);

      const matchesFilter =
        filter === "ALL" || complaintStatus === filter;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        String(complaint.id).includes(searchText) ||
        (complaint.title || "").toLowerCase().includes(searchText) ||
        (complaint.description || "").toLowerCase().includes(searchText) ||
        (complaint.category || "").toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [complaints, filter, search]);

  const getStatusClass = (status) => {
    const value = normalizeStatus(status);

    if (value === "RESOLVED") return "resolved";
    if (value === "IN_PROGRESS") return "progress";
    if (value === "REJECTED") return "rejected";

    return "pending";
  };

  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const exportCSV = () => {
    const rows = [
      ["ID", "Title", "Description", "Category", "Status", "Created At"],
      ...filteredComplaints.map((c) => [
        c.id,
        c.title,
        c.description,
        c.category,
        getStatusLabel(c.status),
        c.createdAt,
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "complaints-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportPDF = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF();

      doc.setFontSize(18);
      doc.text("Resolve - Complaints Report", 14, 18);

      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);

      autoTable(doc, {
        startY: 32,
        head: [["ID", "Title", "Category", "Status", "Date"]],
        body: filteredComplaints.map((c) => [
          c.id,
          c.title || "",
          c.category || "",
          getStatusLabel(c.status),
          formatDate(c.createdAt),
        ]),
        styles: {
          fontSize: 8,
        },
      });

      doc.save("complaints-report.pdf");
    } catch (err) {
      setError("PDF export failed. Check jspdf dependencies.");
    }
  };

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div>
          <h2>Resolve Admin</h2>
          <span>Complaint Management Dashboard</span>
        </div>

        <div className="admin-header-actions">
          <span className="admin-name">
            {user?.name || "Administrator"}
          </span>

          <button onClick={onLogout} className="admin-logout">
            Logout
          </button>
        </div>
      </header>

      <main className="admin-main">
        <section className="admin-welcome">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Monitor complaints and manage user requests.</p>
          </div>

          <button onClick={fetchComplaints} className="admin-refresh">
            ↻ Refresh
          </button>
        </section>

        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Complaints</span>
            <h2>{stats.total}</h2>
          </div>

          <div className="admin-stat-card">
            <span>Pending</span>
            <h2>{stats.pending}</h2>
          </div>

          <div className="admin-stat-card">
            <span>In Progress</span>
            <h2>{stats.progress}</h2>
          </div>

          <div className="admin-stat-card">
            <span>Resolved</span>
            <h2>{stats.resolved}</h2>
          </div>
        </section>

        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>Complaint Management</h2>
              <p>Review, update and communicate about complaints.</p>
            </div>

            <div className="admin-export-actions">
              <button onClick={exportCSV}>Export CSV</button>
              <button onClick={exportPDF}>Export PDF</button>
            </div>
          </div>

          <div className="admin-filters">
            <input
              type="search"
              placeholder="Search by ID, title, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="admin-error">{error}</div>}
          {success && <div className="admin-success">{success}</div>}

          {loading ? (
            <div className="admin-empty">Loading complaints...</div>
          ) : filteredComplaints.length === 0 ? (
            <div className="admin-empty">No complaints found.</div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Complaint</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredComplaints.map((complaint) => (
                    <tr key={complaint.id}>
                      <td>#{complaint.id}</td>

                      <td className="admin-complaint-cell">
                        <strong>{complaint.title || "Untitled"}</strong>
                        <small>
                          {(complaint.description || "").slice(0, 65)}
                          {(complaint.description || "").length > 65
                            ? "..."
                            : ""}
                        </small>
                      </td>

                      <td>{complaint.category || "General"}</td>

                      <td>
                        <span
                          className={`admin-status ${getStatusClass(
                            complaint.status
                          )}`}
                        >
                          {getStatusLabel(complaint.status)}
                        </span>
                      </td>

                      <td>{formatDate(complaint.createdAt)}</td>

                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            onClick={() => setSelectedComplaint(complaint)}
                          >
                            View
                          </button>

                          <button
                            type="button"
                            onClick={() => setChatComplaint(complaint)}
                          >
                            Open Chat
                          </button>

                          <select
                            value={normalizeStatus(complaint.status)}
                            disabled={updatingId === complaint.id}
                            onChange={(e) =>
                              updateStatus(complaint, e.target.value)
                            }
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-section">
          <h2>Notifications</h2>
          <AdminNotifications />
        </section>
      </main>

      {selectedComplaint && (
        <div
          className="admin-modal-overlay"
          onClick={() => setSelectedComplaint(null)}
        >
          <div
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="admin-modal-close"
              onClick={() => setSelectedComplaint(null)}
            >
              ✕
            </button>

            <h2>{selectedComplaint.title}</h2>

            <p>
              <strong>Complaint ID:</strong> #{selectedComplaint.id}
            </p>

            <p>
              <strong>Category:</strong>{" "}
              {selectedComplaint.category || "General"}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {getStatusLabel(selectedComplaint.status)}
            </p>

            <p>
              <strong>Description:</strong>
            </p>

            <p>{selectedComplaint.description}</p>

            <p>
              <strong>Submitted:</strong>{" "}
              {formatDate(selectedComplaint.createdAt)}
            </p>

            <button
              onClick={() => {
                setChatComplaint(selectedComplaint);
                setSelectedComplaint(null);
              }}
            >
              Open Complaint Chat
            </button>
          </div>
        </div>
      )}

      {chatComplaint && (
        <div
          className="admin-modal-overlay"
          onClick={() => setChatComplaint(null)}
        >
          <div
            className="admin-chat-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-chat-modal-header">
              <div>
                <h2>Complaint #{chatComplaint.id}</h2>
                <p>{chatComplaint.title}</p>
              </div>

              <button onClick={() => setChatComplaint(null)}>
                ✕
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

export default AdminDashboard;
