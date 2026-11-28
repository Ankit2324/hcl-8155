
import { useCallback, useEffect, useRef, useState } from "react";
import "./ChatPanel.css";

function ChatPanel({ complaintId, user }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  const token = localStorage.getItem("token");

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  });

  const fetchMessages = useCallback(async (silent = false) => {
    if (!complaintId || !token) return;

    try {
      const response = await fetch(
        `http://localhost:8080/api/complaints/${complaintId}/chat`,
        { method: "GET", headers: getHeaders() }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Chat access denied. Please login again.");
        }
        throw new Error("Could not load chat messages.");
      }

      const data = await response.json();
      setMessages(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      if (!silent) setError(err.message || "Unable to load chat.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [complaintId, token]);

  useEffect(() => {
    fetchMessages();

    const timer = window.setInterval(() => fetchMessages(true), 4000);

    return () => window.clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (event) => {
    event.preventDefault();

    const message = draft.trim();

    if (!message || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(
        `http://localhost:8080/api/complaints/${complaintId}/chat`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ message })
        }
      );

      if (!response.ok) {
        const responseText = await response.text();
        throw new Error(responseText || "Message could not be sent.");
      }

      const savedMessage = await response.json();

      setMessages((previous) => {
        if (previous.some((item) => item.id === savedMessage.id)) {
          return previous;
        }
        return [...previous, savedMessage];
      });

      setDraft("");
    } catch (err) {
      setError(err.message || "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const currentUserId = user?.id;

  return (
    <section className="chat-panel">
      <div className="chat-panel-heading">
        <div>
          <h3>Complaint Discussion</h3>
          <p>Chat with the complaint support team</p>
        </div>

        <span className="chat-live-indicator">● Live</span>
      </div>

      <div className="chat-messages" aria-live="polite">
        {loading ? (
          <div className="chat-empty-state">
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-empty-state">
            <span className="chat-empty-icon">✉</span>
            <strong>No messages yet</strong>
            <span>Send a message to start the conversation.</span>
          </div>
        ) : (
          messages.map((item) => {
            const ownMessage =
              currentUserId != null &&
              String(item.senderId) === String(currentUserId);

            return (
              <div
                className={`chat-message-row ${
                  ownMessage ? "own-message" : "other-message"
                }`}
                key={item.id}
              >
                <div className="chat-message-bubble">
                  <div className="chat-message-meta">
                    <strong>
                      {ownMessage
                        ? "You"
                        : item.senderName || item.senderRole || "Support"}
                    </strong>

                    <span>{item.senderRole || ""}</span>
                  </div>

                  <p>{item.message}</p>

                  <time>
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleString("en-IN")
                      : ""}
                  </time>
                </div>
              </div>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      <form className="chat-compose" onSubmit={sendMessage}>
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type your message..."
          maxLength={5000}
          aria-label="Chat message"
          disabled={sending}
        />

        <button type="submit" disabled={!draft.trim() || sending}>
          {sending ? "Sending..." : "Send"}
          <span aria-hidden="true">➤</span>
        </button>
      </form>

      <div className="chat-panel-footnote">
        Messages refresh automatically every few seconds.
      </div>
    </section>
  );
}

export default ChatPanel;
