import React from "react";

export default function WarningModal({ open, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div className="aqua-modal-backdrop">
      <div className="aqua-modal">
        <h3>⚠️ False Complaint Warning</h3>
        <p>
          If this complaint is found to be <strong>false or fake</strong>, you
          will be <strong>penalised</strong> and your{" "}
          <strong>account will be frozen</strong>.
        </p>
        <p>Do you confirm that all details and the uploaded photo are genuine?</p>
        <div className="aqua-modal-actions">
          <button type="button" className="aqua-btn-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="aqua-btn-danger" onClick={onConfirm}>
            Yes, I Confirm & Submit
          </button>
        </div>
      </div>
    </div>
  );
}