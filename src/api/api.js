const API_BASE = "http://localhost:8080/api/reporter/issues";

const TOKEN = "eyJhbGciOiJIUzM4NCJ9.eyJzdWIiOiJteXJlcG9ydGVyQGdtYWlsLmNvbSIsInVzZXJJZCI6Niwicm9sZSI6IlJFUE9SVEVSIiwibmFtZSI6IlJlcG9ydGVyIE9uZSIsImlhdCI6MTc5NzY1NjE3OSwiZXhwIjoxNzk3NzQyNTc5fQ.XBxNfO8kKJOZR7VI8ZCQSndeC7bBIz_X4Wq05HQnXpEuQM0bPauTLLu0OWkR64Pv";

const getAuthHeaders = (isJson = true) => {
  const token = TOKEN || localStorage.getItem("token");
  return {
    ...(isJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export async function fetchMyIssues() {
  const res = await fetch(`${API_BASE}/my`, {
    headers: getAuthHeaders(false),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Failed to load issues (${res.status})`);
  }
  return res.json();
}

export async function createIssue(payload) {
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Failed to create issue (${res.status})`);
  }
  return res.json();
}

export async function uploadIssuePhoto(issueId, file) {
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch(`${API_BASE}/${issueId}/upload-photo`, {
    method: "POST",
    headers: getAuthHeaders(false),
    body: fd,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Failed to upload photo (${res.status})`);
  }
  return res.json();
}

export async function submitIssueFeedback(issueId, feedback) {
  const res = await fetch(`${API_BASE}/${issueId}/feedback`, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(feedback),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Failed to submit feedback (${res.status})`);
  }
  return res.text();
}