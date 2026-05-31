/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { sampleDatasets } from './utils/sampleData';
import { runProphetForecast } from './utils/prophetEngine';
import { InteractiveForecastChart } from './components/InteractiveForecastChart';
import { SeasonalDecompositionChart } from './components/SeasonalDecompositionChart';
import { DataImporter } from './components/DataImporter';
import { AIAnalystCard } from './components/AIAnalystCard';
import { ModelConfig, SalesDataRow } from './types';
import { motion } from 'motion/react';
import { 
  TrendingUp, 
  Calendar, 
  Settings, 
  Database, 
  LineChart, 
  Sliders, 
  FileText, 
  UploadCloud, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  CheckCircle2, 
  Sparkles,
  BarChart2,
  DollarSign
} from 'lucide-react';

export default function App() {
  // Navigation active state
  const [activeTab, setActiveTab] = useState<'forecast' | 'trends' | 'ai' | 'import'>('forecast');
  
  // Custom uploaded dataset or Sample datasets
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('retail');
  const [customData, setCustomData] = useState<SalesDataRow[] | null>(null);

  // Default Prophet model credentials & constraints
  const [config, setConfig] = useState<ModelConfig>({
    horizonMonths: 12,
    confidenceInterval: 90,
    changepointSensitivity: 0.5,
    enableYearly: true,
    enableMonthly: true,
    enableWeekly: false,
    growthMode: 'linear',
    whatIfAdjustment: 0 // Sliders offset % for future simulations
  });

  // Resolve current dataset
  const activeDatasetObj = useMemo(() => {
    if (selectedDatasetId === 'custom' && customData) {
      return {
        id: 'custom',
        name: 'Série Customizada (CSV)',
        description: 'Dados carregados via importação de arquivo local.',
        currency: 'R$',
        data: customData
      };
    }
    return sampleDatasets.find(d => d.id === selectedDatasetId) || sampleDatasets[0];
  }, [selectedDatasetId, customData]);

  // Execute additive forecasting calculation on data changes
  const forecastResults = useMemo(() => {
    return runProphetForecast(activeDatasetObj.data, config);
  }, [activeDatasetObj, config]);

  // Handle custom data loaded trigger
  const handleCustomDataImported = (data: SalesDataRow[]) => {
    setCustomData(data);
    setSelectedDatasetId('custom');
    setActiveTab('forecast'); // Switch directly to visual prediction graph
  };

  // Switch back to pre-saved sample dataset
  const handleDatasetSelection = (id: string) => {
    setSelectedDatasetId(id);
    if (id !== 'custom') {
      setCustomData(null);
    }
  };

  // Model statistics computations
  const totalForecastValue = useMemo(() => {
    const futureOnly = forecastResults.forecast.filter(f => f.isForecast);
    return futureOnly.reduce((sum, item) => sum + item.yhat, 0);
  }, [forecastResults]);

  const maxProjectedMonthOutput = useMemo(() => {
    const futureOnly = forecastResults.forecast.filter(f => f.isForecast);
    if (futureOnly.length === 0) return { date: '', yhat: 0 };
    return futureOnly.reduce((max, item) => item.yhat > max.yhat ? item : max, { date: '', yhat: -Infinity });
  }, [forecastResults]);

  // Calculate Average Precision margin +/- value based on future standard deviation limits
  const averageConfidenceAmplitudePercentage = useMemo(() => {
    const futureOnly = forecastResults.forecast.filter(f => f.isForecast);
    if (futureOnly.length === 0) return 0;
    const sums = futureOnly.reduce((acc, curr) => {
      const amplitude = curr.yhat_upper - curr.yhat_lower;
      const pctOfYhat = curr.yhat > 0 ? (amplitude / curr.yhat) * 100 : 0;
      return acc + pctOfYhat;
    }, 0);
    return Math.round(sums / futureOnly.length);
  }, [forecastResults]);

  const formattedCurrency = activeDatasetObj.currency;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-800 font-sans antialiased dark:bg-zinc-950 dark:text-zinc-100 selection:bg-indigo-100 selection:text-indigo-900 pb-16">
      {/* GLORIOUS CONTAINER FRAMEWORK */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* HEADER BRANDING PANEL */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-zinc-200 dark:border-zinc-900">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none">
                <LineChart className="w-4 h-4" />
              </span>
              <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white font-mono uppercase">
                PrevisSales Prophet
              </h1>
              <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-bold tracking-wider px-2 py-0.5 rounded uppercase">
                Prophet Core
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
              Sistema integrado de modelagem matemática e inteligência de vendas. Analisa o histórico sazonal anual por decomposição de tendência, identifica oscilações recorrentes e cria projeções com premissas editáveis de negócio.
            </p>
          </div>

          {/* ACTIVE DATABASE TOGGLER */}
          <div className="flex flex-wrap items-center gap-2.5 bg-zinc-100 dark:bg-zinc-900 p-1.5 rounded-xl border border-zinc-200/50 dark:border-zinc-800/40">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider pl-2 pr-1">
              Série de Teste:
            </span>
            {sampleDatasets.map((ds) => (
              <button
                key={ds.id}
                onClick={() => handleDatasetSelection(ds.id)}
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ${
                  selectedDatasetId === ds.id
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700 hover:bg-white/40 dark:hover:bg-zinc-800/20'
                }`}
              >
                {ds.name.split(' - ')[0]}
              </button>
            ))}
            {customData && (
              <button
                onClick={() => handleDatasetSelection('custom')}
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all flex items-center gap-1.5 ${
                  selectedDatasetId === 'custom'
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Planilha CSV
              </button>
            )}
          </div>
        </header>

        {/* METRICS Bento Grid CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          
          <div className="bg-white dark:bg-zinc-950 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-900 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Receita Projetada
            </span>
            <div className="mt-2.5">
              <span className="text-xl font-extrabold text-zinc-900 dark:text-white block font-mono">
                {formattedCurrency} {Math.round(totalForecastValue).toLocaleString('pt-BR')}
              </span>
              <span className="text-[10px] text-gray-400 block mt-1">
                Faturamento acumulado em +{config.horizonMonths} meses.
              </span>
            </div>
            <div className="mt-3.5 flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/20 flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" />
                +{forecastResults.summary.growthPercentage}%
              </span>
              <span className="text-gray-400 font-normal">Crescimento secular</span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-900 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Média de Margem de Erro
            </span>
            <div className="mt-2.5">
              <span className="text-xl font-extrabold text-zinc-900 dark:text-white block font-mono">
                ± {averageConfidenceAmplitudePercentage}%
              </span>
              <span className="text-[10px] text-gray-400 block mt-1">
                Amplitude média dos desvios futuros.
              </span>
            </div>
            <div className="mt-3.5 text-[10px] text-gray-400 flex items-center gap-1.5">
              <span className="font-mono text-zinc-800 dark:text-zinc-200">
                L: {config.confidenceInterval}% Confiança
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-900 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Pico de Projeção Comercial
            </span>
            <div className="mt-2.5">
              <span className="text-xl font-extrabold text-zinc-900 dark:text-white block font-mono">
                {formattedCurrency} {maxProjectedMonthOutput.yhat.toLocaleString('pt-BR')}
              </span>
              <span className="text-[10px] text-gray-400 block mt-1">
                Expectativa máxima no período preditivo.
              </span>
            </div>
            <div className="mt-3.5 text-[10px] text-zinc-500 font-medium font-mono uppercase tracking-wider">
              {maxProjectedMonthOutput.date ? new Date(maxProjectedMonthOutput.date + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : '-'}
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-950 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-900 shadow-sm flex flex-col justify-between">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">
              Coeficiente Match R2
            </span>
            <div className="mt-2.5">
              <span className="text-xl font-extrabold text-zinc-900 dark:text-white block font-mono">
                {forecastResults.summary.r2Score}
              </span>
              <span className="text-[10px] text-gray-400 block mt-1">
                Grau de colinearidade matemática ajustado.
              </span>
            </div>
            <div className="mt-3.5 text-[10px] flex items-center gap-1.5 text-zinc-400">
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${forecastResults.summary.r2Score > 0.8 ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20 dark:text-indigo-400' : 'bg-amber-50 text-amber-600'}`}>
                {forecastResults.summary.r2Score > 0.8 ? 'Excelente Aderência' : 'Volatilidade Histórica'}
              </span>
            </div>
          </div>

        </section>

        {/* WORKSPACE LAYOUT (Dynamic settings bar + Tab contents) */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-8 items-start">
          
          {/* LEFT COLUMN: SIDEBAR CONFIGURATOR - PROPHET CONSTANTS AND WHAT-IF CONTROL */}
          <section className="lg:col-span-4 bg-white dark:bg-zinc-950 p-5 border border-zinc-200 dark:border-zinc-900 rounded-2xl text-left space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-900">
              <Settings className="w-4 h-4 text-gray-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-200">
                Hiperparâmetros do Algoritmo
              </h3>
            </div>

            {/* Config Horizon */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                Horizonte de Previsão
              </label>
              <select
                value={config.horizonMonths}
                onChange={(e) => setConfig(prev => ({ ...prev, horizonMonths: parseInt(e.target.value) }))}
                className="w-full text-xs font-semibold px-3 py-2 border border-zinc-200 dark:border-zinc-800 rounded-lg bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value={3}>Curto Prazo: 3 meses futuros</option>
                <option value={6}>Médio Prazo: 6 meses futuros</option>
                <option value={12}>Anual: 12 meses futuros</option>
                <option value={18}>Longo Prazo: 18 meses futuros</option>
              </select>
            </div>

            {/* Model Growth Mode setting */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                Modo de Crescimento Secundário
              </label>
              <div className="grid grid-cols-2 gap-2 bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, growthMode: 'linear' }))}
                  className={`text-[10px] font-bold uppercase py-1.5 rounded transition-all ${
                    config.growthMode === 'linear'
                      ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  Linear
                </button>
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, growthMode: 'flat' }))}
                  className={`text-[10px] font-bold uppercase py-1.5 rounded transition-all ${
                    config.growthMode === 'flat'
                      ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-700'
                  }`}
                >
                  Sem Crescimento
                </button>
              </div>
            </div>

            {/* Confidence margin scale */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                Intervalo de Confiança Preditor ({config.confidenceInterval}%)
              </label>
              <div className="flex gap-2.5">
                {[80, 90, 95].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, confidenceInterval: level }))}
                    className={`flex-1 text-[10px] font-mono font-bold py-1 px-2 border rounded-md transition-all ${
                      config.confidenceInterval === level
                        ? 'border-indigo-500 bg-indigo-50/10 text-indigo-600 dark:text-indigo-400'
                        : 'border-zinc-200 dark:border-zinc-800 text-gray-500'
                    }`}
                  >
                    {level}%
                  </button>
                ))}
              </div>
            </div>

            {/* Sensitivity of trend point mutations (changepoints) */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                <label>Adaptabilidade às Mudanças</label>
                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                  {config.changepointSensitivity.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1.0"
                step="0.1"
                value={config.changepointSensitivity}
                onChange={(e) => setConfig(prev => ({ ...prev, changepointSensitivity: parseFloat(e.target.value) }))}
                className="w-full h-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
              <span className="text-[9px] text-gray-400 block mt-0.5">
                Garante se a linha de tendência acompanha variações rápidas históricas (sensibilidade alta) ou se mantém uma regressão global rígida (sensibilidade baixa).
              </span>
            </div>

            {/* Sazonalidade toggle triggers */}
            <div className="space-y-2 pb-2">
              <label className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                Controle de Ondas Sazonais Aditivas
              </label>
              
              <div className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                <div className="text-left">
                  <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">Sazonalidade Anual</span>
                  <span className="block text-[9px] text-gray-400">Ciclos do mês de calendário</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.enableYearly}
                  onChange={(e) => setConfig(prev => ({ ...prev, enableYearly: e.target.checked }))}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-zinc-300"
                />
              </div>

              <div className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800">
                <div className="text-left">
                  <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">Sazonalidade Mensal</span>
                  <span className="block text-[9px] text-gray-400">Ciclos do dia do mês (1 a 31)</span>
                </div>
                <input
                  type="checkbox"
                  checked={config.enableMonthly}
                  onChange={(e) => setConfig(prev => ({ ...prev, enableMonthly: e.target.checked }))}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-zinc-300"
                />
              </div>
            </div>

            {/* WHAT-IF SIMULATION PANEL SLIDER */}
            <div className="p-4 bg-indigo-50/25 dark:bg-zinc-900 rounded-xl border border-indigo-100/30 space-y-3 text-left">
              <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 font-bold">
                <Sliders className="w-4 h-4" />
                <span className="text-[11px] uppercase tracking-wider">Simulador de Cenários (What-if)</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed leading-tight">
                Simula impactos futuros agregados (+/- %) na taxa base de faturamento para guiar planos de contingência de estoque ou expansão:
              </p>

              <div className="space-y-1 mt-2">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-gray-500">Ajuste de Campanha:</span>
                  <span className={`font-bold ${config.whatIfAdjustment > 0 ? 'text-emerald-500' : config.whatIfAdjustment < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                    {config.whatIfAdjustment > 0 ? '+' : ''}{config.whatIfAdjustment}% faturamento
                  </span>
                </div>
                <input
                  type="range"
                  min="-100"
                  max="100"
                  step="5"
                  value={config.whatIfAdjustment}
                  onChange={(e) => setConfig(prev => ({ ...prev, whatIfAdjustment: parseInt(e.target.value) }))}
                  className="w-full h-1 bg-zinc-300 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[8px] text-gray-400 font-mono">
                  <span>Retração Severa (-100%)</span>
                  <span>Neutro</span>
                  <span>Meta Otimista (+100%)</span>
                </div>
              </div>

              {config.whatIfAdjustment !== 0 && (
                <button
                  onClick={() => setConfig(prev => ({ ...prev, whatIfAdjustment: 0 }))}
                  className="w-full text-center text-[9px] text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center gap-1 hover:underline"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  Redefinir Simulação para Neutro
                </button>
              )}
            </div>

            {/* Series timeline status info */}
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-900 text-[10px] text-gray-400 flex items-center justify-between">
              <span>Série analisada: {activeDatasetObj.data.length} meses</span>
              <span className="font-mono">Faturamento em {formattedCurrency}</span>
            </div>

          </section>

          {/* RIGHT COLUMN: GRAPHS & TAB NAVIGATION AND ACTIVE PANELS */}
          <section className="lg:col-span-8 space-y-6">
            
            {/* TAB SELECTOR CONTROL BUTTONS */}
            <div className="flex bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200/40 dark:border-zinc-800/40 select-none">
              <button
                onClick={() => setActiveTab('forecast')}
                className={`flex-1 py-2 text-xs rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'forecast'
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700 hover:bg-white/40 dark:hover:bg-zinc-800/10'
                }`}
              >
                <LineChart className="w-3.5 h-3.5" />
                Gráfico de Projeção
              </button>
              <button
                onClick={() => setActiveTab('trends')}
                className={`flex-1 py-2 text-xs rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'trends'
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700 hover:bg-white/40 dark:hover:bg-zinc-800/10'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
                Tendências & Sazonalidade
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`flex-1 py-2 text-xs rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'ai'
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700 hover:bg-white/40 dark:hover:bg-zinc-800/10'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Analista de IA
              </button>
              <button
                onClick={() => setActiveTab('import')}
                className={`flex-1 py-2 text-xs rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'import'
                    ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 hover:text-zinc-700 hover:bg-white/40 dark:hover:bg-zinc-800/10'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Importar Dados
              </button>
            </div>

            {/* ACTIVE TAB DISPLAY PANEL */}
            <div className="w-full">
              
              {/* TAB PANEL 1: PROPHET INTERACTIVE LINE GRAPH PREDICTOR */}
              {activeTab === 'forecast' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="bg-white dark:bg-zinc-950 p-6 border border-zinc-200 dark:border-zinc-900 rounded-2xl space-y-6 text-left"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                       Ajuste Regressivo e Projeção do Prophet
                    </h3>
                    <p className="text-xs text-gray-400 mt-1">
                      {activeDatasetObj.description}
                    </p>
                  </div>

                  {config.whatIfAdjustment !== 0 && (
                    <div className="bg-amber-55/15 border border-amber-500/20 text-amber-800 dark:text-amber-400 p-3 rounded-lg text-xs">
                      ⚠️ <strong className="font-bold">Simulação de Cenário Ativa:</strong> O faturamento futuro projetado está ajustado em {' '}
                      <strong className="underline">{config.whatIfAdjustment > 0 ? '+' : ''}{config.whatIfAdjustment}%</strong> para simular dinâmicas mercadológicas extraordinárias.
                    </div>
                  )}

                  {/* CUSTOM PLOT ELEMENT */}
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-xl border border-zinc-100 dark:border-zinc-900">
                    <InteractiveForecastChart 
                      data={forecastResults.forecast} 
                      currency={formattedCurrency} 
                    />
                  </div>

                  {/* FOOTNOTE GUIDELINES */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-100 dark:border-zinc-900 rounded-xl">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">Como ler o intervalo de confiança?</span>
                      <p className="text-gray-400 text-[11px] leading-relaxed">
                        A faixa translúcida indica onde a receita futura provavelmente flutuará de acordo com a variação histórica padrão. À medida que avançamos nos meses da projeção, a margem de segurança cresce indicando o aumento de entropia comum a séries mercadológicas.
                      </p>
                    </div>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-100 dark:border-zinc-900 rounded-xl">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">Entendendo a convergência R²</span>
                      <p className="text-gray-400 text-[11px] leading-relaxed">
                        Nosso modelo gerou {forecastResults.summary.r2Score} pontos de ajuste de dispersão histórica. Uma pontuação superior a 0.85 valida que o nicho comercial possuí forte estabilidade de expansão e ciclos sazonais recorrentes excelentes para provisionamento estratégico.
                      </p>
                    </div>
                  </div>

                </motion.div>
              )}

              {/* TAB PANEL 2: COMPONENTS DECOMPOSITION TRACKS */}
              {activeTab === 'trends' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6 text-left"
                >
                  <SeasonalDecompositionChart 
                    data={forecastResults.forecast} 
                    config={config} 
                    currency={formattedCurrency} 
                  />

                  {/* DETAILED CYCLICAL METRICS */}
                  <div className="bg-white dark:bg-zinc-950 p-6 border border-zinc-200 dark:border-zinc-900 rounded-2xl">
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
                      Diagnóstico de Elasticidade de Sazonalidade
                    </h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900 rounded-xl space-y-2">
                        <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block uppercase tracking-wider">
                          Mapeamento Sazonal de Extremos
                        </span>
                        
                        <div className="space-y-1 mt-3 text-xs">
                          <div className="flex justify-between items-center py-1">
                            <span className="text-gray-500">Mês de Pico Histórico:</span>
                            <span className="font-bold text-emerald-600 font-mono">
                              {new Date(forecastResults.summary.peakMonth.date + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'long' })}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-t border-dashed border-zinc-100 dark:border-zinc-900">
                            <span className="text-gray-500">Valor de Pico Histórico:</span>
                            <span className="font-bold text-zinc-800 dark:text-zinc-200 font-mono">
                              {formattedCurrency} {forecastResults.summary.peakMonth.value.toLocaleString('pt-BR')}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-t border-dashed border-zinc-100 dark:border-zinc-900">
                            <span className="text-gray-500">Mês de Baixa Histórica:</span>
                            <span className="font-bold text-red-500 font-mono">
                              {new Date(forecastResults.summary.lowMonth.date + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'long' })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-100 dark:border-zinc-900 rounded-xl space-y-2">
                        <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block uppercase tracking-wider">
                          Metas de Ajuste de Saneamento
                        </span>
                        <p className="text-[11px] text-gray-400 leading-relaxed leading-snug">
                          A Sazonalidade Anual foi estimada utilizando médias de desvios ponderados. Esses desvios são aditivos: cada ponto adiciona ou subtrai uma quantia fixa no faturamento residual, ajudando no controle e provisões de suprimentos antes de meses de retração.
                        </p>
                      </div>
                    </div>
                  </div>

                </motion.div>
              )}

              {/* TAB PANEL 3: COGNITIVE GEMINI MULTI-ANALYSIS REPORT CARD */}
              {activeTab === 'ai' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <AIAnalystCard 
                    historicalData={activeDatasetObj.data} 
                    forecastData={forecastResults.forecast} 
                    summary={forecastResults.summary} 
                    config={config} 
                  />
                </motion.div>
              )}

              {/* TAB PANEL 4: DRAG-AND-DROP FILE INTERPOLATOR FILE IMPORTER */}
              {activeTab === 'import' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <DataImporter 
                    onDataImported={handleCustomDataImported} 
                    currentCount={activeDatasetObj.data.length} 
                  />
                </motion.div>
              )}

            </div>

          </section>

        </main>
        
        {/* FOOTER */}
        <footer className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-900 text-center text-gray-400 select-none text-[10px] space-y-1">
          <p>PrevisSales Prophet — Data Intelligence Labs © 2026</p>
          <p className="text-[9px] text-zinc-500 font-mono">Modo: Full-Stack Express Engine + React SPA | Modelo: gemini-3.5-flash</p>
        </footer>

      </div>
    </div>
  );
}
