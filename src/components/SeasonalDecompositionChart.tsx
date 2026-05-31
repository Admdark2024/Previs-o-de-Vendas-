/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { ForecastResultRow, ModelConfig } from '../types';

interface SeasonalDecompositionChartProps {
  data: ForecastResultRow[];
  config: ModelConfig;
  currency: string;
}

export const SeasonalDecompositionChart: React.FC<SeasonalDecompositionChartProps> = ({
  data,
  config,
  currency
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 700 });
  const [activeTab, setActiveTab] = useState<'trend' | 'yearly'>('trend');

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        setDimensions({ width: Math.max(300, entry.contentRect.width) });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const width = dimensions.width;
  const height = 180;
  const margin = { top: 20, right: 30, bottom: 30, left: 65 };
  const graphWidth = width - margin.left - margin.right;
  const graphHeight = height - margin.top - margin.bottom;

  // 1. COMPUTE TREND TIMELINE
  const trendsOnly = data.map(d => d.trend);
  const minTrend = Math.min(...trendsOnly);
  const maxTrend = Math.max(...trendsOnly) * 1.05;

  const trendPoints = data.map((d, i) => {
    const x = margin.left + (i / (data.length - 1)) * graphWidth;
    const ratio = (d.trend - minTrend) / ((maxTrend - minTrend) || 1);
    const y = margin.top + graphHeight - ratio * graphHeight;
    return { x, y, item: d };
  });

  const trendPath = trendPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');

  // 2. YEARLY SEASONAL EFFECT (Month by Month)
  const monthsList = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
    'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'
  ];

  // Derive monthly average seasonal delta from our dataset
  const seasonalByMonth = Array(12).fill(0);
  const seasonalCounts = Array(12).fill(0);
  data.forEach(d => {
    const m = new Date(d.date).getMonth();
    seasonalByMonth[m] += d.seasonal;
    seasonalCounts[m]++;
  });

  const monthlyOffsets = seasonalByMonth.map((sum, i) =>
    seasonalCounts[i] > 0 ? sum / seasonalCounts[i] : 0
  );

  const minSeas = Math.min(...monthlyOffsets, -100);
  const maxSeas = Math.max(...monthlyOffsets, 100);
  const absBound = Math.max(Math.abs(minSeas), Math.abs(maxSeas)) * 1.1; // symmetric zero anchor

  const getMonthlyY = (val: number) => {
    // Normalizes around zero (middle of chart)
    const ratio = (val - (-absBound)) / (absBound * 2);
    return margin.top + graphHeight - ratio * graphHeight;
  };

  const yearlyPoints = monthlyOffsets.map((val, i) => {
    const x = margin.left + (i / 11) * graphWidth;
    const y = getMonthlyY(val);
    return { x, y, val, label: monthsList[i] };
  });

  const yearlyPath = yearlyPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');

  return (
    <div className="w-full bg-white dark:bg-zinc-950 p-5 border border-zinc-200 dark:border-zinc-900 rounded-xl" ref={containerRef}>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Decomposição de Componentes (Prophet)
          </h4>
          <p className="text-xs text-gray-400">
            Fatorando padrões lineares de crescimento e impactos cíclicos.
          </p>
        </div>
        <div className="flex bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('trend')}
            className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${
              activeTab === 'trend'
                ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 hover:text-zinc-700'
            }`}
          >
            Linha de Tendência
          </button>
          <button
            onClick={() => setActiveTab('yearly')}
            className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${
              activeTab === 'yearly'
                ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 hover:text-zinc-700'
            }`}
          >
            Efeito Sazonal (Anual)
          </button>
        </div>
      </div>

      {activeTab === 'trend' ? (
        <div>
          <div className="mb-2 flex justify-between items-center">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              Tendência de Crescimento
            </span>
            <span className="text-[10px] font-mono text-zinc-400">
              Crescimento secular de longo prazo livre de ruídos sazonais
            </span>
          </div>

          <svg width={width} height={height} className="overflow-visible">
            {/* Draw Horizontal Grids */}
            {[0, 0.5, 1].map((ratio, i) => {
              const val = minTrend + ratio * (maxTrend - minTrend);
              const y = margin.top + graphHeight - ratio * graphHeight;
              return (
                <g key={i} className="opacity-40">
                  <line
                    x1={margin.left}
                    y1={y}
                    x2={margin.left + graphWidth}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeWidth={0.5}
                    className="dark:stroke-zinc-800"
                  />
                  <text
                    x={margin.left - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[9px] font-mono fill-gray-400 dark:fill-zinc-500"
                  >
                    {currency} {val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(0)}
                  </text>
                </g>
              );
            })}

            {/* Line Chart Path */}
            <path d={trendPath} fill="none" stroke="#4f46e5" strokeWidth={2} />

            {/* X labels */}
            {[0, Math.floor(data.length / 2), data.length - 1].map((idx, i) => {
              const p = trendPoints[idx];
              if (!p) return null;
              const date = new Date(p.item.date).toLocaleDateString('pt-BR', {
                month: 'short',
                year: '2-digit'
              });
              return (
                <text
                  key={i}
                  x={p.x}
                  y={margin.top + graphHeight + 18}
                  textAnchor="middle"
                  className="text-[9px] font-mono fill-gray-400 dark:fill-zinc-500"
                >
                  {date}
                </text>
              );
            })}
          </svg>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex justify-between items-center">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              Fator Corretivo Sazonal
            </span>
            <span className="text-[10px] font-mono text-zinc-400">
              Desvio absoluto médio do mês de calendário vs taxa base
            </span>
          </div>

          {!config.enableYearly ? (
            <div className="h-[120px] flex items-center justify-center bg-zinc-50 dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
              <p className="text-xs text-gray-400">
                A Sazonalidade Anual foi desativada nas configurações de simulação.
              </p>
            </div>
          ) : (
            <svg width={width} height={height} className="overflow-visible">
              {/* Zero Anchor */}
              <line
                x1={margin.left}
                y1={getMonthlyY(0)}
                x2={margin.left + graphWidth}
                y2={getMonthlyY(0)}
                stroke="#64748b"
                strokeWidth={1}
                className="opacity-70 dark:opacity-40"
              />
              <text
                x={margin.left - 10}
                y={getMonthlyY(0) + 3}
                textAnchor="end"
                className="text-[9px] font-mono fill-zinc-500 font-bold"
              >
                Base
              </text>

              {/* Upper Bound Grid */}
              <line
                x1={margin.left}
                y1={getMonthlyY(absBound)}
                x2={margin.left + graphWidth}
                y2={getMonthlyY(absBound)}
                stroke="#ef4444"
                strokeWidth={0.5}
                strokeDasharray="2,2"
                className="opacity-50"
              />
              <text
                x={margin.left - 10}
                y={getMonthlyY(absBound) + 4}
                textAnchor="end"
                className="text-[8px] font-mono fill-red-500"
              >
                +{currency} {(absBound / 1000).toFixed(0)}k
              </text>

              {/* Lower Bound Grid */}
              <line
                x1={margin.left}
                y1={getMonthlyY(-absBound)}
                x2={margin.left + graphWidth}
                y2={getMonthlyY(-absBound)}
                stroke="#3266ad"
                strokeWidth={0.5}
                strokeDasharray="2,2"
                className="opacity-50"
              />
              <text
                x={margin.left - 10}
                y={getMonthlyY(-absBound) + 4}
                textAnchor="end"
                className="text-[8px] font-mono fill-blue-500"
              >
                -{currency} {(absBound / 1000).toFixed(0)}k
              </text>

              {/* Smooth Seasonal Wave */}
              <path d={yearlyPath} fill="none" stroke="#10b981" strokeWidth={2.5} />

              {/* Monthly Anchor dots */}
              {yearlyPoints.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={3.5}
                    fill={p.val >= 0 ? '#10b981' : '#3266ad'}
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                  <text
                    x={p.x}
                    y={margin.top + graphHeight + 18}
                    textAnchor="middle"
                    className="text-[9px] font-mono font-medium fill-gray-400 dark:fill-zinc-500"
                  >
                    {p.label}
                  </text>
                  {/* Miniature offset labels above columns */}
                  <text
                    x={p.x}
                    y={p.val >= 0 ? p.y - 8 : p.y + 11}
                    textAnchor="middle"
                    className="text-[8px] font-mono opacity-85 fill-gray-500"
                  >
                    {p.val >= 0 ? '+' : ''}{(p.val / 1000).toFixed(1)}k
                  </text>
                </g>
              ))}
            </svg>
          )}
        </div>
      )}
    </div>
  );
};
