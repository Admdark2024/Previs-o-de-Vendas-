/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SalesDataRow {
  date: string; // YYYY-MM-DD
  sales: number;
  category?: string;
  channel?: string;
}

export interface ForecastResultRow {
  date: string;
  actual: number | null;
  trend: number;
  seasonal: number;
  yhat: number;
  yhat_lower: number;
  yhat_upper: number;
  isForecast: boolean;
}

export interface ModelConfig {
  horizonMonths: number;      // e.g., 3, 6, 12, 18
  confidenceInterval: number; // e.g., 80, 90, 95
  changepointSensitivity: number; // 0.1 to 1.0 (controlling trend flexibility)
  enableYearly: boolean;      // Additive Fourier yearly Component
  enableMonthly: boolean;     // Additive Fourier monthly Component
  enableWeekly: boolean;      // Additive Fourier weekly Component
  growthMode: 'linear' | 'flat';
  whatIfAdjustment: number;   // -100 to 100 percentage multiplier for promotional simulation
}

export interface SeasonalComponentInsight {
  name: string;
  importance: 'Alta' | 'Média' | 'Baixa' | 'Nula';
  peakMonth?: string;
  peakDayOfWeek?: string;
  description: string;
}

export interface AnalysisSummary {
  trendDirection: 'Alta' | 'Queda' | 'Estável';
  averageMonthlySales: number;
  growthPercentage: number;
  peakMonth: { date: string; value: number };
  lowMonth: { date: string; value: number };
  seasonalComponents: SeasonalComponentInsight[];
  r2Score: number; // Mathematical match coefficient
}

export interface DatasetModel {
  id: string;
  name: string;
  description: string;
  currency: string;
  data: SalesDataRow[];
}
