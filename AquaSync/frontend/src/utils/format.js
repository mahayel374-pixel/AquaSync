export const ISSUE_CATEGORIES = [
  { value: 'BURST_PIPE', label: 'Burst Pipe' },
  { value: 'DAMAGED_PIPE', label: 'Damaged Pipe' },
  { value: 'LEAKING_TAP', label: 'Leaking Public Tap' },
  { value: 'OVERFLOWING_TANK', label: 'Overflowing Tank' },
  { value: 'OVERFLOW', label: 'Water Overflow' },
  { value: 'OTHER', label: 'Other Water Loss' },
];

export const ISSUE_STATUSES = [
  'OPEN',
  'ACCEPTED',
  'INSPECTING',
  'IN_PROGRESS',
  'RESOLVED',
  'DUPLICATE',
  'REOPENED',
];

export const PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export const SEVERITIES = [
  { value: 'MAJOR', label: 'Major — Heavy gushing / rapid water loss' },
  { value: 'MODERATE', label: 'Moderate — Steady stream or continuous leak' },
  { value: 'MINOR', label: 'Minor — Slow drip or occasional overflow' },
];

export const AFFECTED_ZONES = [
  { value: 'SINGLE_HOUSE', label: 'Single Household (~10 people)' },
  { value: 'RESIDENTIAL_STREET', label: 'Residential Street (~50 people)' },
  { value: 'MARKET_ROAD', label: 'Market / Commercial Road (~100 people)' },
  { value: 'CRITICAL_FACILITY', label: 'Critical Facility — Hospital/School (~200+ people)' },
];

export const formatEnumLabel = (value) => {
  if (!value) return '—';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatRelativeTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
};

export const getPriorityColor = (priority) => {
  switch (priority) {
    case 'CRITICAL':
      return '#dc2626';
    case 'HIGH':
      return '#ea580c';
    case 'MEDIUM':
      return '#d97706';
    case 'LOW':
      return '#059669';
    default:
      return '#0284c7';
  }
};

export const getStatusColor = (status) => {
  switch (status) {
    case 'OPEN':
      return '#0284c7';
    case 'ACCEPTED':
      return '#7c3aed';
    case 'INSPECTING':
      return '#d97706';
    case 'IN_PROGRESS':
      return '#ea580c';
    case 'RESOLVED':
      return '#059669';
    case 'DUPLICATE':
      return '#64748b';
    case 'REOPENED':
      return '#dc2626';
    default:
      return '#0284c7';
  }
};

export const formatLiters = (value) => {
  if (value === null || value === undefined) return '0 L';
  return `${Number(value).toLocaleString()} L`;
};

export const getInitials = (name) => {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
};
