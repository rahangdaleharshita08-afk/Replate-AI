import React, { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, MapPin } from 'lucide-react';
import { Donation, NgoMatchRecommendation } from '@/types';
import { cn } from '@/utils/formatters';

interface InteractiveMapProps {
  donation: Donation;
  matches: NgoMatchRecommendation[];
  selectedNgoId: string | null;
  onSelectNgo: (ngoId: string) => void;
}

/**
 * Self-contained interactive geospatial coordinate map for NGO Matching.
 * Plots donor origin, concentric distance rings, and ranked NGO hubs without
 * requiring external map API keys.
 */
export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  donation,
  matches,
  selectedNgoId,
  onSelectNgo,
}) => {
  const [zoom, setZoom] = useState(1);

  const projectPoint = (coords: { lat: number; lng: number }) => {
    const centerLat = donation.coordinates.lat;
    const centerLng = donation.coordinates.lng;
    const scale = 3200;
    const x = 250 + (coords.lng - centerLng) * scale;
    const y = 160 - (coords.lat - centerLat) * scale;
    return {
      x: Math.max(40, Math.min(460, x)),
      y: Math.max(36, Math.min(284, y)),
    };
  };

  const donorPt = projectPoint(donation.coordinates);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#E7E2D2] bg-[#F4F8F2]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE8D8] bg-white/90 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#14532D]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#14532D]" /> Donor Origin
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Confirmed Claim
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Estimated Match
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out map"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#52525B] hover:bg-[#FAF9F4]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset map zoom"
            onClick={() => setZoom(1)}
            className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#52525B] hover:bg-[#FAF9F4]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom in map"
            onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#52525B] hover:bg-[#FAF9F4]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative h-[320px] w-full overflow-hidden">
        <svg
          viewBox="0 0 500 320"
          className="h-full w-full transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          role="img"
          aria-label="Interactive NGO proximity matching map"
        >
          {/* Subtle grid */}
          <defs>
            <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#DCE8D8" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="500" height="320" fill="url(#map-grid)" />

          {/* Road-like visual guides */}
          <path d="M 30 90 Q 250 120 470 75" stroke="#E7E2D2" strokeWidth="6" fill="none" />
          <path d="M 90 280 Q 240 190 420 260" stroke="#E7E2D2" strokeWidth="5" fill="none" />

          {/* Radius rings */}
          <circle
            cx={donorPt.x}
            cy={donorPt.y}
            r="65"
            fill="rgba(20, 83, 45, 0.05)"
            stroke="#B8D2B1"
            strokeDasharray="4 4"
          />
          <circle
            cx={donorPt.x}
            cy={donorPt.y}
            r="130"
            fill="none"
            stroke="#C5DAC0"
            strokeDasharray="4 4"
          />

          {/* Connection lines from donor to NGOs */}
          {matches.map((m) => {
            const pt = projectPoint(m.ngo.coordinates);
            const isSelected = selectedNgoId === m.ngo.id;
            return (
              <line
                key={`line-${m.ngo.id}`}
                x1={donorPt.x}
                y1={donorPt.y}
                x2={pt.x}
                y2={pt.y}
                stroke={
                  m.matchStatus === 'confirmed_claim'
                    ? '#10B981'
                    : isSelected
                      ? '#14532D'
                      : '#9CA3AF'
                }
                strokeWidth={isSelected ? 2.5 : 1.5}
                strokeDasharray={m.matchStatus === 'confirmed_claim' ? undefined : '4 3'}
              />
            );
          })}

          {/* Donor pin */}
          <g transform={`translate(${donorPt.x}, ${donorPt.y})`}>
            <circle r="11" fill="#14532D" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              y="22"
              textAnchor="middle"
              className="fill-[#14532D] text-[10px] font-semibold"
            >
              Donor ({donation.city})
            </text>
          </g>

          {/* NGO pins */}
          {matches.map((m) => {
            const pt = projectPoint(m.ngo.coordinates);
            const isSelected = selectedNgoId === m.ngo.id;
            const fillColor =
              m.matchStatus === 'confirmed_claim' ? '#059669' : '#D97706';

            return (
              <g
                key={m.ngo.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => onSelectNgo(m.ngo.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select ${m.ngo.name}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNgo(m.ngo.id);
                  }
                }}
              >
                <circle
                  r={isSelected ? 15 : 11}
                  fill={isSelected ? 'rgba(20, 83, 45, 0.16)' : 'transparent'}
                />
                <circle r="9" fill={fillColor} stroke="#FFFFFF" strokeWidth="2" />
                <text
                  y="-14"
                  textAnchor="middle"
                  className={cn(
                    'text-[10px] font-semibold',
                    isSelected ? 'fill-[#14532D]' : 'fill-[#18181B]'
                  )}
                >
                  {m.ngo.name.split(' ').slice(0, 2).join(' ')} ({m.distanceKm} km)
                </text>
              </g>
            );
          })}
        </svg>

        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#52525B] shadow-xs">
          <MapPin className="h-3.5 w-3.5 text-[#14532D]" />
          Click any NGO pin to inspect capacity & claim compatibility
        </div>
      </div>
    </div>
  );
};
