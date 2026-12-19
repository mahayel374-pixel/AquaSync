import React, { useState } from "react";

export default function FeedbackModal({ issue, onClose, onSubmit }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  if (!issue) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(issue.id, { rating: Number(rating), comment: comment.trim() });
      setComment("");
      setRating(5);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="aqua-modal-backdrop">
      <div className="aqua-modal">
        <h3 style={{ color: "#0f172a" }}>Give Feedback for Issue #{issue.id}</h3>
        <form onSubmit={handleSubmit} className="aqua-form-grid" style={{ gridTemplateColumns: "1fr" }}>
          <label>
            <span>Rating (1 to 5) <span className="req-star">*</span></span>
            <select value={rating} onChange={(e) => setRating(e.target.value)} required>
              <option value={5}>5 - Excellent</option>
              <option value={4}>4 - Good</option>
              <option value={3}>3 - Average</option>
              <option value={2}>2 - Poor</option>
              <option value={1}>1 - Very Poor</option>
            </select>
          </label>
          <label>
            <span>Comment</span>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your feedback about the resolution..."
            />
          </label>
          <div className="aqua-modal-actions">
            <button type="button" className="aqua-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="aqua-btn-submit" disabled={saving}>
              {saving ? "Saving..." : "Submit Feedback"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}