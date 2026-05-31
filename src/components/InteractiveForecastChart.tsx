/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { ForecastResultRow } from '../types';

interface InteractiveForecastChartProps {
  data: ForecastResultRow[];
  currency: string;
}

export const InteractiveForecastChart: React.FC<InteractiveForecastChartProps> = ({ data, currency }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 700, height: 350 });
  const [hoveredPoint, setHoveredPoint] = useState<ForecastResultRow | null>(null);
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);

  // Resize listener
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(300, width),
          height: Math.max(250, height)
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  if (!data || data.length === 0) {
    return (
      <div className="h-[350px] w-full flex items-center justify-center bg-gray-50 dark:bg-zinc-900 border border-dashed border-gray-200 dark:border-zinc-800 rounded-xl">
        <p className="text-sm text-gray-400">Nenhum dado disponível para plotagem.</p>
      </div>
    );
  }

  // Margin spacing
  const margin = { top: 30, right: 30, bottom: 40, left: 65 };
  const chartWidth = dimensions.width - margin.left - margin.right;
  const chartHeight = dimensions.height - margin.top - margin.bottom;

  // Extract min/max bounds
  const yValues = data.flatMap(d => [
    d.actual || 0,
    d.yhat,
    d.yhat_lower,
    d.yhat_upper
  ]).filter(v => v !== null && v !== undefined);

  const minY = 0; // standard commercial sales baseline
  const maxY = Math.max(...yValues) * 1.1; // 10% ceiling padding

  // Translate coordinates helper
  const getX = (index: number) => {
    return margin.left + (index / (data.length - 1)) * chartWidth;
  };

  const getY = (val: number) => {
    const ratio = (val - minY) / (maxY - minY);
    return margin.top + chartHeight - ratio * chartHeight;
  };

  // Generate path coordinates
  const points = data.map((d, i) => ({
    x: getX(i),
    yActual: d.actual !== null ? getY(d.actual) : null,
    yHat: getY(d.yhat),
    yLower: getY(d.yhat_lower),
    yUpper: getY(d.yhat_upper),
    item: d,
    index: i
  }));

  // Create shaded polygon path for Confidence Band (lower to upper back to lower)
  let confidencePath = '';
  if (points.length > 0) {
    const upperLine = points.map(p => `${p.x},${p.yUpper}`).join(' ');
    const lowerLine = [...points].reverse().map(p => `${p.x},${p.yLower}`).join(' ');
    confidencePath = `M ${upperLine} L ${lowerLine} Z`;
  }

  // Actual history line path
  const actualPoints = points.filter(p => p.yActual !== null);
  const actualPath = actualPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.yActual}`).join(' ');

  // Prophet simulation projection line path (entire series)
  const prophetPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.yHat}`).join(' ');

  // Highlight points
  const thresholdIdx = data.findIndex(d => d.isForecast);

  // Split history prophet and forecast prophet for distinct styles
  const historyProphetPoints = points.slice(0, thresholdIdx >= 0 ? thresholdIdx : points.length);
  const historyProphetPath = historyProphetPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.yHat}`).join(' ');

  const projectionPoints = points.slice(thresholdIdx >= 0 ? thresholdIdx - 1 : 0);
  const projectionPath = projectionPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.yHat}`).join(' ');

  // Mouse interactivity tracker
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const mouseX = e.clientX - rect.left - margin.left;

    // Find nearest data point proportional to horizontal location
    const pct = mouseX / chartWidth;
    let pointIdx = Math.round(pct * (data.length - 1));
    pointIdx = Math.max(0, Math.min(data.length - 1, pointIdx));

    const nearest = points[pointIdx];
    if (nearest) {
      setHoveredPoint(nearest.item);
      setHoverCoords({
        x: nearest.x,
        y: nearest.yActual !== null ? nearest.yActual : nearest.yHat
      });
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
    setHoverCoords(null);
  };

  // Grid tick generators
  const yTicks = 5;
  const xTicksCount = Math.min(8, data.length);
  const xTickIndices = Array.from({ length: xTicksCount }, (_, i) =>
    Math.floor((i * (data.length - 1)) / (xTicksCount - 1))
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Legend Elements */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mb-4 text-xs font-medium text-gray-500 dark:text-zinc-400">
        <label className="flex items-center gap-2">
          <span className="w-4 h-3 bg-indigo-600 rounded-sm"></span>
          <span>Faturamento Real</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-4 h-3 border-b-2 border-emerald-500"></span>
          <span>Modelo Prophet (Histórico Ajustado)</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-4 h-1 border-b-2 border-dashed border-red-500"></span>
          <span>Projeção Futura</span>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-4 h-3 bg-red-500/10 border border-red-500/25 rounded-sm"></span>
          <span>Margem de Incerteza (Confiança)</span>
        </label>
      </div>

      <svg
        width={dimensions.width}
        height={dimensions.height}
        className="overflow-visible select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          {/* Gradient definitions */}
          <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="lowerGrad" stopColor="#ef4444" stopOpacity="0.08" />
        </defs>

        {/* 1. DRAW GRID LINES */}
        {Array.from({ length: yTicks }).map((_, i) => {
          const val = minY + (i / (yTicks - 1)) * (maxY - minY);
          const y = getY(val);
          return (
            <g key={i} className="opacity-40 dark:opacity-20">
              <line
                x1={margin.left}
                y1={y}
                x2={margin.left + chartWidth}
                y2={y}
                stroke="#d1d5db"
                strokeWidth={0.5}
                strokeDasharray={val === 0 ? 'none' : '4,4'}
                className="dark:stroke-zinc-700"
              />
              <text
                x={margin.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-[10px] font-mono fill-gray-400 dark:fill-zinc-500"
              >
                {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* X Axis labels */}
        {xTickIndices.map((idx, i) => {
          const p = points[idx];
          if (!p) return null;
          const date = new Date(p.item.date);
          const formattedDate = date.toLocaleDateString('pt-BR', {
            month: 'short',
            year: '2-digit'
          });

          return (
            <g key={i} className="opacity-90">
              <line
                x1={p.x}
                y1={margin.top + chartHeight}
                x2={p.x}
                y2={margin.top + chartHeight + 6}
                stroke="#9ca3af"
                strokeWidth={0.5}
                className="dark:stroke-zinc-700"
              />
              <text
                x={p.x}
                y={margin.top + chartHeight + 20}
                textAnchor="middle"
                className="text-[10px] font-mono fill-gray-400 dark:fill-zinc-500"
              >
                {formattedDate}
              </text>
            </g>
          );
        })}

        {/* 2. DRAW MODEL INTRINSIC PATHS */}
        {/* Shaded Area lower-upper band */}
        {confidencePath && (
          <path
            d={confidencePath}
            fill="url(#actualGrad)"
            className="fill-zinc-500/10 dark:fill-zinc-400/5 stroke-red-500/10 stroke-[0.5]"
          />
        )}

        {/* Prophet History Fitted line */}
        {historyProphetPath && (
          <path
            d={historyProphetPath}
            fill="none"
            stroke="#10b981"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        )}

        {/* Actual Sales Polyline */}
        {actualPath && (
          <path
            d={actualPath}
            fill="none"
            stroke="#4f46e5"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Prophet Future Projection dashed line */}
        {projectionPath && (
          <path
            d={projectionPath}
            fill="none"
            stroke="#ef4444"
            strokeWidth={2}
            strokeDasharray="4,4"
            strokeLinecap="round"
          />
        )}

        {/* Draw vertical threshold delimiter for when forecast starts */}
        {thresholdIdx >= 0 && points[thresholdIdx] && (
          <g>
            <line
              x1={points[thresholdIdx].x}
              y1={margin.top}
              x2={points[thresholdIdx].x}
              y2={margin.top + chartHeight}
              stroke="#9ca3af"
              strokeWidth={1}
              strokeDasharray="2,2"
              className="dark:stroke-zinc-600"
            />
            <text
              x={points[thresholdIdx].x + 4}
              y={margin.top + 10}
              className="text-[9px] font-bold text-gray-500 fill-zinc-400 dark:fill-zinc-500 uppercase tracking-widest"
            >
              Fase Preditiva
            </text>
          </g>
        )}

        {/* 3. HOVER INDICATOR STICK & MARKERS */}
        {hoverCoords && hoveredPoint && (
          <g>
            {/* Guide line */}
            <line
              x1={hoverCoords.x}
              y1={margin.top}
              x2={hoverCoords.x}
              y2={margin.top + chartHeight}
              stroke="#6366f1"
              strokeWidth={1}
              opacity={0.4}
              strokeDasharray="3,3"
            />

            {/* Hovered point circles */}
            {hoveredPoint.actual !== null && (
              <circle
                cx={hoverCoords.x}
                cy={getY(hoveredPoint.actual)}
                r={5}
                fill="#4f46e5"
                stroke="#ffffff"
                strokeWidth={1.5}
                className="shadow"
              />
            )}

            <circle
              cx={hoverCoords.x}
              cy={getY(hoveredPoint.yhat)}
              r={4}
              fill={hoveredPoint.isForecast ? '#ef4444' : '#10b981'}
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          </g>
        )}
      </svg>

      {/* FLOAT TOOLTIP OVERLAY */}
      {hoverCoords && hoveredPoint && (
        <div
          className="absolute z-10 pointer-events-none p-3 bg-white/95 dark:bg-zinc-950/95 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl text-left scale-90 transition-all duration-75"
          style={{
            left: `${hoverCoords.x - 100}px`,
            top: `${Math.max(10, hoverCoords.y - 120)}px`,
            width: '210px'
          }}
        >
          <div className="flex justify-between items-center mb-1 pb-1 border-b border-zinc-100 dark:border-zinc-900">
            <span className="text-[11px] font-mono font-bold text-zinc-400">
              {new Date(hoveredPoint.date).toLocaleDateString('pt-BR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </span>
            <span
              className={`text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-bold ${
                hoveredPoint.isForecast
                  ? 'bg-red-50 text-red-600 dark:bg-red-950/45 dark:text-red-400'
                  : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/45 dark:text-indigo-400'
              }`}
            >
              {hoveredPoint.isForecast ? 'Projeção' : 'Realizado'}
            </span>
          </div>
          <div className="space-y-1 text-xs">
            {hoveredPoint.actual !== null && (
              <div className="flex justify-between">
                <span className="text-gray-500">Valor Real:</span>
                <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400">
                  {currency} {hoveredPoint.actual.toLocaleString('pt-BR')}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Prophet Yhat:</span>
              <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
                {currency} {hoveredPoint.yhat.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="flex justify-between border-t border-dashed border-zinc-100 dark:border-zinc-900 pt-1 mt-1">
              <span className="text-[10px] text-gray-400">Mínimo Esperado:</span>
              <span className="text-[10px] font-mono text-zinc-400">
                {currency} {hoveredPoint.yhat_lower.toLocaleString('pt-BR')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] text-gray-400">Máximo Esperado:</span>
              <span className="text-[10px] font-mono text-zinc-400">
                {currency} {hoveredPoint.yhat_upper.toLocaleString('pt-BR')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
