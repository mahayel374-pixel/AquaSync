import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Crosshair,
  MapPin,
  AlertTriangle,
  Send,
  Info,
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import IssueMap from '../components/IssueMap';
import { StatusBadge, PriorityBadge } from '../components/Badges';
import { issuesApi, reporterApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AFFECTED_ZONES, ISSUE_CATEGORIES, SEVERITIES, formatEnumLabel } from '../utils/format';

const toLocalInputValue = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export default function ReportIssuePage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    category: 'LEAKING_TAP',
    description: '',
    address: '',
    latitude: '17.385044',
    longitude: '78.486671',
    observedAt: toLocalInputValue(),
    estimatedSeverity: 'MODERATE',
    affectedZone: 'RESIDENTIAL_STREET',
    nearCriticalFacility: false,
    criticalFacilityType: '',
    declarationAccepted: false,
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [loadingNearby, setLoadingNearby] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const latNum = Number(form.latitude);
  const lngNum = Number(form.longitude);
  const hasValidCoords =
    form.latitude !== '' &&
    form.longitude !== '' &&
    Number.isFinite(latNum) &&
    Number.isFinite(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180;

  useEffect(() => {
    if (!hasValidCoords) return;
    const timer = setTimeout(async () => {
      setLoadingNearby(true);
      try {
        const list = await issuesApi.getNearby(latNum, lngNum, 250);
        setNearby(Array.isArray(list) ? list : []);
      } catch {
        setNearby([]);
      } finally {
        setLoadingNearby(false);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [latNum, lngNum, hasValidCoords]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.warning('Browser geolocation is not available. Select a location on the map or enter coordinates manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        toast.success('GPS location captured. Please confirm the pin position and address.');
        setLocating(false);
      },
      () => {
        toast.warning('Could not fetch GPS location. Click or drag the map pin manually.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapPick = (lat, lng) => {
    setForm((prev) => ({ ...prev, latitude: String(lat), longitude: String(lng) }));
    setFieldErrors((prev) => ({ ...prev, latitude: undefined, longitude: undefined }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WEBP, GIF).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be under 10 MB.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const errs = {};
    if (!form.category) errs.category = 'Please choose an issue category.';
    if (!form.description.trim() || form.description.trim().length < 10) {
      errs.description = 'Please describe the issue (at least 10 characters).';
    }
    if (!form.address.trim()) errs.address = 'Please enter the street address or landmark.';
    if (!hasValidCoords) errs.latitude = 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.';
    if (!form.observedAt) errs.observedAt = 'Please select when you observed the issue.';
    if (!form.declarationAccepted) {
      errs.declarationAccepted = 'You must confirm the authenticity declaration before submitting.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) {
      toast.warning('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      // Do NOT send owner/reporter ID, priority, status, or audit timestamps — backend generates them.
      const payload = {
        category: form.category,
        description: form.description.trim(),
        address: form.address.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        observedAt: form.observedAt.length === 16 ? `${form.observedAt}:00` : form.observedAt,
        estimatedSeverity: form.estimatedSeverity,
        affectedZone: form.affectedZone,
        nearCriticalFacility: Boolean(form.nearCriticalFacility),
        criticalFacilityType: form.nearCriticalFacility ? form.criticalFacilityType.trim() : null,
        declarationAccepted: Boolean(form.declarationAccepted),
      };

      const created = await reporterApi.createIssue(payload);

      if (photoFile && created?.id) {
        try {
          await reporterApi.uploadPhoto(created.id, photoFile);
        } catch (uploadErr) {
          toast.warning(`Report #${created.id} submitted, but photo upload failed: ${extractErrorMessage(uploadErr)}`);
          navigate(`/issues/${created.id}`);
          return;
        }
      }

      toast.success(`Water-loss report #${created.id} submitted successfully!`);
      navigate(`/issues/${created.id}`);
    } catch (err) {
      const data = err.response?.data;
      if (data?.fieldErrors) setFieldErrors(data.fieldErrors);
      setError(extractErrorMessage(err, 'Failed to submit report.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="Report Water Leakage"
      subtitle="Submit a location-aware public water-loss report for coordinator review"
    >
      {error && <div className="alert alert-danger border-0 shadow-sm small mb-4">{error}</div>}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-4">
          {/* Left: Form fields */}
          <div className="col-lg-6">
            <div className="aqua-card-static mb-4">
              <div className="aqua-card-header">
                <h6 className="mb-0 fw-bold">1. Issue Details</h6>
              </div>
              <div className="aqua-card-body">
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label-aqua">Issue Category *</label>
                    <select
                      className={`form-select ${fieldErrors.category ? 'is-invalid' : ''}`}
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {ISSUE_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                    {fieldErrors.category && <div className="text-danger small mt-1">{fieldErrors.category}</div>}
                  </div>

                  <div className="col-12">
                    <label className="form-label-aqua">Description *</label>
                    <textarea
                      rows={3}
                      className={`form-control ${fieldErrors.description ? 'is-invalid' : ''}`}
                      placeholder="Describe the leak size, flow rate, duration, and any hazards nearby..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                    {fieldErrors.description && <div className="text-danger small mt-1">{fieldErrors.description}</div>}
                  </div>

                  <div className="col-md-6">
                    <label className="form-label-aqua">Estimated Severity *</label>
                    <select
                      className="form-select"
                      value={form.estimatedSeverity}
                      onChange={(e) => setForm({ ...form, estimatedSeverity: e.target.value })}
                    >
                      {SEVERITIES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label-aqua">Observed Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      className={`form-control ${fieldErrors.observedAt ? 'is-invalid' : ''}`}
                      value={form.observedAt}
                      onChange={(e) => setForm({ ...form, observedAt: e.target.value })}
                    />
                    {fieldErrors.observedAt && <div className="text-danger small mt-1">{fieldErrors.observedAt}</div>}
                  </div>

                  <div className="col-12">
                    <label className="form-label-aqua">Affected Zone</label>
                    <select
                      className="form-select"
                      value={form.affectedZone}
                      onChange={(e) => setForm({ ...form, affectedZone: e.target.value })}
                    >
                      {AFFECTED_ZONES.map((z) => (
                        <option key={z.value} value={z.value}>{z.label}</option>
                      ))}
                    </select>
                    <div className="form-text">
                      The server automatically calculates the official priority score from severity, zone, and facility proximity.
                    </div>
                  </div>

                  <div className="col-12">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="nearCritical"
                        checked={form.nearCriticalFacility}
                        onChange={(e) => setForm({ ...form, nearCriticalFacility: e.target.checked })}
                      />
                      <label className="form-check-label small fw-medium" htmlFor="nearCritical">
                        Near a critical facility (Hospital, School, Water Pumping Station, Shelter)
                      </label>
                    </div>
                  </div>

                  {form.nearCriticalFacility && (
                    <div className="col-12">
                      <label className="form-label-aqua">Critical Facility Type / Name</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g., Government Primary School, City Hospital"
                        value={form.criticalFacilityType}
                        onChange={(e) => setForm({ ...form, criticalFacilityType: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="aqua-card-static mb-4">
              <div className="aqua-card-header">
                <h6 className="mb-0 fw-bold">2. Photo Evidence (Optional)</h6>
              </div>
              <div className="aqua-card-body">
                <label
                  htmlFor="issue-photo-input"
                  className="d-flex flex-column align-items-center justify-content-center p-4 rounded-3 border border-2"
                  style={{ borderStyle: 'dashed', borderColor: '#cbd5e1', background: '#f8fbfd', cursor: 'pointer' }}
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="rounded-3 img-fluid mb-2"
                      style={{ maxHeight: 200, objectFit: 'cover' }}
                    />
                  ) : (
                    <>
                      <Camera size={28} color="#0d8a93" className="mb-2" />
                      <div className="small fw-semibold text-dark">Click to upload a photo</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        JPG, PNG, WEBP or GIF (max 10 MB). EXIF capture time extracted automatically.
                      </div>
                    </>
                  )}
                  {photoFile && (
                    <div className="small text-success fw-medium mt-1 d-inline-flex align-items-center gap-1">
                      <CheckCircle2 size={14} /> {photoFile.name}
                    </div>
                  )}
                </label>
                <input
                  id="issue-photo-input"
                  type="file"
                  accept="image/*"
                  className="d-none"
                  onChange={handlePhotoChange}
                />
              </div>
            </div>

            <div className="aqua-card-static p-4">
              <div className="form-check mb-3">
                <input
                  className={`form-check-input ${fieldErrors.declarationAccepted ? 'is-invalid' : ''}`}
                  type="checkbox"
                  id="declaration"
                  checked={form.declarationAccepted}
                  onChange={(e) => {
                    setForm({ ...form, declarationAccepted: e.target.checked });
                    setFieldErrors((prev) => ({ ...prev, declarationAccepted: undefined }));
                  }}
                />
                <label className="form-check-label small" htmlFor="declaration">
                  <strong>Authenticity Declaration *:</strong> I confirm this report reflects a genuine
                  public water-loss issue I observed, to the best of my knowledge.
                </label>
                {fieldErrors.declarationAccepted && (
                  <div className="text-danger small mt-1">{fieldErrors.declarationAccepted}</div>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-aqua w-100 py-2">
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" />
                    Submitting report...
                  </>
                ) : (
                  <>
                    <Send size={16} /> Submit Water-Loss Report
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Location picker & nearby suggestions */}
          <div className="col-lg-6">
            <div className="aqua-card-static mb-4">
              <div className="aqua-card-header">
                <div className="d-flex align-items-center gap-2">
                  <MapPin size={18} color="#0d8a93" />
                  <h6 className="mb-0 fw-bold">3. Location Selector *</h6>
                </div>
                <button
                  type="button"
                  onClick={handleUseGps}
                  disabled={locating}
                  className="btn-aqua-outline btn-sm"
                >
                  <Crosshair size={15} /> {locating ? 'Locating...' : 'Use My GPS'}
                </button>
              </div>
              <div className="aqua-card-body">
                <div className="mb-3">
                  <label className="form-label-aqua">Street Address / Landmark *</label>
                  <input
                    type="text"
                    className={`form-control ${fieldErrors.address ? 'is-invalid' : ''}`}
                    placeholder="e.g., Near Central Bus Stand, Main Road, Sector 4"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                  {fieldErrors.address && <div className="text-danger small mt-1">{fieldErrors.address}</div>}
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <label className="form-label-aqua">Latitude *</label>
                    <input
                      type="number"
                      step="any"
                      className={`form-control ${fieldErrors.latitude ? 'is-invalid' : ''}`}
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label-aqua">Longitude *</label>
                    <input
                      type="number"
                      step="any"
                      className={`form-control ${fieldErrors.latitude ? 'is-invalid' : ''}`}
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    />
                  </div>
                  {fieldErrors.latitude && <div className="col-12 text-danger small">{fieldErrors.latitude}</div>}
                </div>

                <IssueMap
                  height={330}
                  pins={nearby}
                  pickerPosition={hasValidCoords ? [latNum, lngNum] : null}
                  onPickLocation={handleMapPick}
                  radiusMeters={250}
                  zoom={15}
                />

                <div className="d-flex align-items-start gap-2 mt-2 text-muted" style={{ fontSize: 12 }}>
                  <Info size={14} className="flex-shrink-0 mt-1" />
                  <span>
                    Click the map or drag the teal pin to set the exact leak location. GPS identifies the
                    reported location only — it does not independently prove a report is genuine.
                  </span>
                </div>
              </div>
            </div>

            {/* Nearby duplicate suggestions */}
            <div className="aqua-card-static">
              <div className="aqua-card-header">
                <div className="d-flex align-items-center gap-2">
                  <AlertTriangle size={17} color="#d97706" />
                  <h6 className="mb-0 fw-bold">Nearby Reports (within 250m)</h6>
                </div>
                <span className="badge bg-light text-secondary border">
                  {loadingNearby ? 'Checking...' : `${nearby.length} found`}
                </span>
              </div>
              <div className="aqua-card-body">
                {nearby.length === 0 ? (
                  <div className="small text-muted">
                    No existing reports found within 250 meters of the selected coordinates.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    <div className="small text-secondary mb-1">
                      If your leak is the same issue listed below, coordinators can link them as duplicates.
                      You may still submit your report if needed.
                    </div>
                    {nearby.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gap-2 bg-light"
                      >
                        <div className="min-w-0">
                          <div className="small fw-bold text-dark">
                            #{item.id} &middot; {formatEnumLabel(item.category)}
                          </div>
                          <div className="text-muted text-truncate" style={{ fontSize: 12 }}>
                            {item.address}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                          <StatusBadge status={item.status} />
                          <PriorityBadge priority={item.priority} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </AppLayout>
  );
}
