import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { StatusBadge, PriorityBadge } from './Badges';
import { formatEnumLabel, getPriorityColor, getStatusColor } from '../utils/format';

const DEFAULT_CENTER = [17.385, 78.4867]; // Hyderabad default if no pins / no GPS

const makePinIcon = (color, label = '', ring = false) =>
  L.divIcon({
    className: 'aqua-custom-pin',
    html: `<div style="
      width:${ring ? 28 : 24}px;
      height:${ring ? 28 : 24}px;
      border-radius:50% 50% 50% 0;
      background:${color};
      transform:rotate(-45deg);
      border:2.5px solid #ffffff;
      box-shadow:0 3px 10px rgba(6,24,38,0.35);
      display:flex;
      align-items:center;
      justify-content:center;
    "><span style="transform:rotate(45deg);color:#fff;font-size:10px;font-weight:800;">${label}</span></div>`,
    iconSize: [ring ? 28 : 24, ring ? 28 : 24],
    iconAnchor: [ring ? 14 : 12, ring ? 28 : 24],
    popupAnchor: [0, -24],
  });

function MapRecenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center?.[0], center?.[1], zoom, map]);
  return null;
}

function PickerHandler({ onPick }) {
  useMapEvents({
    click(e) {
      if (onPick) onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export default function IssueMap({
  pins = [],
  height = 420,
  center,
  zoom = 13,
  colorBy = 'priority',
  pickerPosition,
  onPickLocation,
  radiusMeters,
  showPopups = true,
  showDetailsLink = true,
}) {
  const resolvedCenter = useMemo(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) return center;
    if (pickerPosition && Number.isFinite(pickerPosition[0]) && Number.isFinite(pickerPosition[1])) {
      return pickerPosition;
    }
    const validPin = pins.find(
      (p) => p.latitude !== null && p.longitude !== null && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude))
    );
    if (validPin) return [Number(validPin.latitude), Number(validPin.longitude)];
    return DEFAULT_CENTER;
  }, [center, pickerPosition, pins]);

  const pickerIcon = useMemo(() => makePinIcon('#0d8a93', '●', true), []);

  return (
    <div style={{ height, width: '100%', borderRadius: 12, overflow: 'hidden', border: '1px solid #e2ecf3' }}>
      <MapContainer
        center={resolvedCenter}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {(center || pickerPosition) && <MapRecenter center={resolvedCenter} zoom={zoom} />}
        {onPickLocation && <PickerHandler onPick={onPickLocation} />}

        {pickerPosition && Number.isFinite(pickerPosition[0]) && Number.isFinite(pickerPosition[1]) && (
          <>
            <Marker
              position={pickerPosition}
              icon={pickerIcon}
              draggable={Boolean(onPickLocation)}
              eventHandlers={
                onPickLocation
                  ? {
                      dragend(e) {
                        const latlng = e.target.getLatLng();
                        onPickLocation(Number(latlng.lat.toFixed(6)), Number(latlng.lng.toFixed(6)));
                      },
                    }
                  : undefined
              }
            >
              <Popup>
                <div className="small">
                  <div className="fw-bold mb-1">Selected Location</div>
                  <div>
                    {pickerPosition[0].toFixed(5)}, {pickerPosition[1].toFixed(5)}
                  </div>
                  {onPickLocation && <div className="text-muted mt-1">Drag pin or click map to adjust.</div>}
                </div>
              </Popup>
            </Marker>
            {radiusMeters > 0 && (
              <Circle
                center={pickerPosition}
                radius={radiusMeters}
                pathOptions={{ color: '#0d8a93', fillColor: '#22d3ee', fillOpacity: 0.14, weight: 1.5 }}
              />
            )}
          </>
        )}

        {pins
          .filter(
            (p) =>
              p.latitude !== null &&
              p.longitude !== null &&
              Number.isFinite(Number(p.latitude)) &&
              Number.isFinite(Number(p.longitude))
          )
          .map((pin) => {
            const color =
              colorBy === 'status' ? getStatusColor(pin.status) : getPriorityColor(pin.priority);
            const icon = makePinIcon(color, pin.markedFake ? '!' : '');
            return (
              <Marker
                key={pin.id}
                position={[Number(pin.latitude), Number(pin.longitude)]}
                icon={icon}
              >
                {showPopups && (
                  <Popup>
                    <div style={{ minWidth: 200 }}>
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                        <strong className="small">Issue #{pin.id}</strong>
                        <PriorityBadge priority={pin.priority} />
                      </div>
                      <div className="small fw-semibold text-dark mb-1">
                        {formatEnumLabel(pin.category)}
                      </div>
                      <div className="small text-muted mb-2">{pin.address}</div>
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <StatusBadge status={pin.status} />
                        {showDetailsLink && (
                          <Link
                            to={`/issues/${pin.id}`}
                            className="small fw-semibold text-decoration-none"
                            style={{ color: '#0d8a93' }}
                          >
                            View Details &rarr;
                          </Link>
                        )}
                      </div>
                    </div>
                  </Popup>
                )}
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
