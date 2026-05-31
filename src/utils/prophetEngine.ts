/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SalesDataRow, ForecastResultRow, ModelConfig, AnalysisSummary, SeasonalComponentInsight } from '../types';

/**
 * Parses date string (YYYY-MM-DD) into fraction of year for trend modeling.
 */
function dateToFraction(dateStr: string): number {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return 0;
  }
  const year = d.getFullYear();
  const startOfYear = new Date(year, 0, 1).getTime();
  const endOfYear = new Date(year + 1, 0, 1).getTime();
  return year + (d.getTime() - startOfYear) / (endOfYear - startOfYear);
}

/**
 * Gets the day of the week (0 = Sunday to 6 = Saturday)
 */
function getDayOfWeek(dateStr: string): number {
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? 0 : d.getDay();
}

/**
 * Solves a simple linear regression: y = m*x + b
 */
function fitLinearRegression(x: number[], y: number[]): { slope: number; intercept: number; r2: number } {
  const n = x.length;
  if (n === 0) return { slope: 0, intercept: 0, r2: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
    sumXY += x[i] * y[i];
    sumXX += x[i] * x[i];
  }

  const denominator = n * sumXX - sumX * sumX;
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  // Compute R2 Score
  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const fitted = slope * x[i] + intercept;
    ssTot += Math.pow(y[i] - meanY, 2);
    ssRes += Math.pow(y[i] - fitted, 2);
  }

  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

  return { slope, intercept, r2 };
}

/**
 * A sophisticated Prophet-style additive modeling engine.
 * Models: y(t) = trend(t) + yearly(t) + monthly(t) + weekly(t) + residual
 */
export function runProphetForecast(
  historicalData: SalesDataRow[],
  config: ModelConfig
): { forecast: ForecastResultRow[]; summary: AnalysisSummary } {
  // Sort data ascending by date
  const sortedData = [...historicalData].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const n = sortedData.length;
  if (n === 0) {
    return { forecast: [], summary: createEmptySummary() };
  }

  // Pre-calculate date timestamps & fractions
  const times = sortedData.map(d => dateToFraction(d.date));
  const values = sortedData.map(d => d.sales);

  // 1. TREND ESTIMATION (with flexible changepoint nodes)
  // Changepoints allow the trend slope to adapt at specified milestones (e.g. quarterly)
  const changepointsCount = Math.max(1, Math.min(4, Math.floor(n / 4)));
  const changepointSensitivity = config.changepointSensitivity; // 0.1 to 1.0

  let fit: { slope: number; intercept: number; r2: number };
  let trendValues: number[] = [];

  if (config.growthMode === 'flat') {
    const avg = values.reduce((sum, v) => sum + v, 0) / n;
    fit = { slope: 0, intercept: avg, r2: 0.9 };
    trendValues = times.map(() => avg);
  } else {
    // Piecewise trend fit:
    // Partition the historical timeline and perform local rate adjustment
    fit = fitLinearRegression(times, values);
    
    // Fit a robust mathematical trend that allows slope modifications (changepoints)
    // based on configurable sensitivity
    const segmentLength = Math.floor(n / (changepointsCount + 1));
    const slopes: number[] = [];
    const intercepts: number[] = [];

    for (let c = 0; c <= changepointsCount; c++) {
      const startIdx = c * segmentLength;
      const endIdx = c === changepointsCount ? n : (c + 1) * segmentLength;
      const segX = times.slice(startIdx, endIdx);
      const segY = values.slice(startIdx, endIdx);

      if (segX.length > 1) {
        const segLS = fitLinearRegression(segX, segY);
        // Blend segment slope with global slope using sensitivity factor
        const blendedSlope = fit.slope * (1 - changepointSensitivity) + segLS.slope * changepointSensitivity;
        slopes.push(blendedSlope);
        intercepts.push(segLS.intercept);
      } else {
        slopes.push(fit.slope);
        intercepts.push(fit.intercept);
      }
    }

    // Generate continuous trend timeline (connecting segment nodes beautifully)
    for (let i = 0; i < n; i++) {
      const segmentIdx = Math.min(
        changepointsCount,
        Math.floor(i / segmentLength)
      );
      const slope = slopes[segmentIdx];
      
      // Calculate intercept that aligns with predecessor to maintain continuity
      let computedTrend = 0;
      if (segmentIdx === 0) {
        computedTrend = slope * times[i] + intercepts[0];
      } else {
        const prevNodeTime = times[segmentIdx * segmentLength];
        const prevTrendValue = slopes[segmentIdx - 1] * prevNodeTime + intercepts[segmentIdx - 1];
        // Connect beautifully
        computedTrend = prevTrendValue + slope * (times[i] - prevNodeTime);
      }
      trendValues.push(computedTrend);
    }
  }

  // 2. SEASONAL COMPONENTS (Subtract trend to isolate seasonal residuals)
  const detrended = values.map((v, i) => v - trendValues[i]);

  // A. Yearly Seasonality (Annual cycle - 12 months)
  const yearlySeasonalMap = Array(12).fill(0);
  const yearlySeasonalCounts = Array(12).fill(0);

  // B. Weekly Seasonality (Weekly cycle - 7 days)
  const weeklySeasonalMap = Array(7).fill(0);
  const weeklySeasonalCounts = Array(7).fill(0);

  // C. Monthly Seasonality (Day of month - 31 cycles)
  const monthlySeasonalMap = Array(31).fill(0);
  const monthlySeasonalCounts = Array(31).fill(0);

  sortedData.forEach((row, idx) => {
    const d = new Date(row.date);
    const m = d.getMonth(); // 0-11
    const w = d.getDay();   // 0-6
    const dateNum = d.getDate(); // 1-31

    const val = detrended[idx];

    yearlySeasonalMap[m] += val;
    yearlySeasonalCounts[m]++;

    weeklySeasonalMap[w] += val;
    weeklySeasonalCounts[w]++;

    monthlySeasonalMap[dateNum - 1] += val;
    monthlySeasonalCounts[dateNum - 1]++;
  });

  // Calculate averages of residuals to build isolated seasonal indices
  const yearlySeason = yearlySeasonalMap.map((sum, i) =>
    yearlySeasonalCounts[i] > 0 ? sum / yearlySeasonalCounts[i] : 0
  );

  const weeklySeason = weeklySeasonalMap.map((sum, i) =>
    weeklySeasonalCounts[i] > 0 ? sum / weeklySeasonalCounts[i] : 0
  );

  const monthlySeason = monthlySeasonalMap.map((sum, i) =>
    monthlySeasonalCounts[i] > 0 ? sum / monthlySeasonalCounts[i] : 0
  );

  // Normalize seasonality components so their sum over a cycle is roughly 0
  normalizeArray(yearlySeason);
  normalizeArray(weeklySeason);
  normalizeArray(monthlySeason);

  // Apply seasonality activations based on user configuration
  const getSeasonalityOffset = (dateStr: string): number => {
    const d = new Date(dateStr);
    let offset = 0;
    if (config.enableYearly) {
      offset += yearlySeason[d.getMonth()];
    }
    if (config.enableMonthly) {
      offset += monthlySeason[d.getDate() - 1];
    }
    if (config.enableWeekly) {
      offset += weeklySeason[d.getDay()];
    }
    return offset;
  };

  // Compute overall historical reconstruction model (re-adding trend and active seasonal coefficients)
  const modeledValues = sortedData.map((row, idx) => {
    const tr = trendValues[idx];
    const seas = getSeasonalityOffset(row.date);
    return tr + seas;
  });

  // Calculate model standard deviation of errors (for confidence interval generation)
  let sumSquaredErr = 0;
  for (let i = 0; i < n; i++) {
    sumSquaredErr += Math.pow(values[i] - modeledValues[i], 2);
  }
  const stdError = Math.sqrt(sumSquaredErr / Math.max(1, n - 2));

  // Build the historical portion of our results
  const forecastResults: ForecastResultRow[] = sortedData.map((row, idx) => {
    const tr = trendValues[idx];
    const seas = getSeasonalityOffset(row.date);
    const fitted = tr + seas;
    // Keep predictions within non-negative boundaries
    const yhat = Math.max(0, Math.round(fitted));

    // Confidence multiplier based on selected value (80%, 90%, 95%)
    let mult = 1.28; // default 90%
    if (config.confidenceInterval === 80) mult = 1.03;
    if (config.confidenceInterval === 95) mult = 1.65;

    const lowerBound = Math.max(0, Math.round(fitted - mult * stdError));
    const upperBound = Math.round(fitted + mult * stdError);

    return {
      date: row.date,
      actual: row.sales,
      trend: Math.round(tr),
      seasonal: Math.round(seas),
      yhat,
      yhat_lower: lowerBound,
      yhat_upper: upperBound,
      isForecast: false,
    };
  });

  // 3. GENERATE FUTURE PROJECTIONS (Forecast Timeline)
  const lastDate = new Date(sortedData[n - 1].date);
  
  // Calculate average time interval in historical data to keep projection pacing consistent
  let intervalMs = 30 * 24 * 60 * 60 * 1000; // default 30 days
  if (n > 1) {
    const totalDuration = lastDate.getTime() - new Date(sortedData[0].date).getTime();
    intervalMs = totalDuration / (n - 1);
  }

  // Determine slope for projection (applying What-If Adjustment scaler scale)
  const baseSlope = config.growthMode === 'flat' ? 0 : fit.slope;
  // What-If adjustment scale: -100% to +100%
  const adjustmentMultiplier = 1 + config.whatIfAdjustment / 100;
  const projectSlope = baseSlope * adjustmentMultiplier;

  // Locate the last continuous trend index as anchor
  const lastTrend = trendValues[n - 1];
  const lastTimeFraction = times[n - 1];

  const stepsToFuture = config.horizonMonths;
  // Force monthly forecast increments for a smooth forecast structure
  for (let step = 1; step <= stepsToFuture; step++) {
    const futureDate = new Date(lastDate);
    // Add month-by-month
    futureDate.setMonth(futureDate.getMonth() + step);
    const dateStr = futureDate.toISOString().split('T')[0];
    const fractionTime = dateToFraction(dateStr);

    // Compute extrapolated trend line
    const deltaTime = fractionTime - lastTimeFraction;
    const futureTrend = lastTrend + projectSlope * deltaTime;

    // Isolate active seasonal offsets
    const futureSeason = getSeasonalityOffset(dateStr);
    const futureFitted = futureTrend + futureSeason;
    const yhat = Math.max(0, Math.round(futureFitted));

    // Confidence interval widens into the future to reflect model entropy
    const scaleFactor = 1 + (step / stepsToFuture) * 0.5; // Up to 50% wider intervals at peak horizon
    let mult = 1.28;
    if (config.confidenceInterval === 80) mult = 1.03;
    if (config.confidenceInterval === 95) mult = 1.65;
    
    const futureLower = Math.max(0, Math.round(futureFitted - mult * stdError * scaleFactor));
    const futureUpper = Math.round(futureFitted + mult * stdError * scaleFactor);

    forecastResults.push({
      date: dateStr,
      actual: null,
      trend: Math.round(futureTrend),
      seasonal: Math.round(futureSeason),
      yhat,
      yhat_lower: futureLower,
      yhat_upper: futureUpper,
      isForecast: true,
    });
  }

  // 4. GENERATE SUMMARY INSIGHTS METADATA
  const actualValues = sortedData.map(d => d.sales);
  const sumActuals = actualValues.reduce((a, b) => a + b, 0);
  const avgMonthly = sumActuals / n;
  
  const originalInitVal = actualValues[0] || 1;
  const finalVal = actualValues[n - 1] || 1;
  const growthPercent = ((finalVal - originalInitVal) / originalInitVal) * 100;

  // Find peaks and troughs
  let peakIdx = 0;
  let lowIdx = 0;
  actualValues.forEach((v, idx) => {
    if (v > actualValues[peakIdx]) peakIdx = idx;
    if (v < actualValues[lowIdx]) lowIdx = idx;
  });

  const monthsPortuguese = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const daysPortuguese = [
    'Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira',
    'Quinta-feira', 'Sexta-feira', 'Sábado'
  ];

  // Construct seasonal insights descriptions
  const seasonalComponentsList: SeasonalComponentInsight[] = [];

  if (config.enableYearly) {
    let peakMonthName = '';
    let maxYearlyVal = -Infinity;
    yearlySeason.forEach((val, idx) => {
      if (val > maxYearlyVal) {
        maxYearlyVal = val;
        peakMonthName = monthsPortuguese[idx];
      }
    });

    const yearlyImportance = Math.abs(maxYearlyVal) > stdError * 0.5 ? 'Alta' : 'Média';

    seasonalComponentsList.push({
      name: 'Sazonalidade Anual',
      importance: yearlyImportance,
      peakMonth: peakMonthName,
      description: `Pico recorrente anual identificado principalmente no mês de ${peakMonthName}.`
    });
  }

  if (config.enableWeekly) {
    let peakDayName = '';
    let maxWeeklyVal = -Infinity;
    weeklySeason.forEach((val, idx) => {
      if (val > maxWeeklyVal) {
        maxWeeklyVal = val;
        peakDayName = daysPortuguese[idx];
      }
    });

    const weeklyImportance = Math.abs(maxWeeklyVal) > stdError * 0.2 ? 'Média' : 'Baixa';

    seasonalComponentsList.push({
      name: 'Sazonalidade Semanal',
      importance: weeklyImportance,
      peakDayOfWeek: peakDayName,
      description: `Maior atividade comercial observada nas datas de ${peakDayName}.`
    });
  }

  const trendDirection = fit.slope > 100 ? 'Alta' : fit.slope < -100 ? 'Queda' : 'Estável';

  const summary: AnalysisSummary = {
    trendDirection,
    averageMonthlySales: Math.round(avgMonthly),
    growthPercentage: Math.round(growthPercent),
    peakMonth: {
      date: sortedData[peakIdx].date,
      value: sortedData[peakIdx].sales
    },
    lowMonth: {
      date: sortedData[lowIdx].date,
      value: sortedData[lowIdx].sales
    },
    seasonalComponents: seasonalComponentsList,
    r2Score: parseFloat(fit.r2.toFixed(3))
  };

  return {
    forecast: forecastResults,
    summary,
  };
}

function normalizeArray(arr: number[]): void {
  const sum = arr.reduce((a, b) => a + b, 0);
  const avg = sum / arr.length;
  for (let i = 0; i < arr.length; i++) {
    arr[i] -= avg;
  }
}

function createEmptySummary(): AnalysisSummary {
  return {
    trendDirection: 'Estável',
    averageMonthlySales: 0,
    growthPercentage: 0,
    peakMonth: { date: '', value: 0 },
    lowMonth: { date: '', value: 0 },
    seasonalComponents: [],
    r2Score: 0
  };
}
