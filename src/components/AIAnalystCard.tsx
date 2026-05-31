/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { SalesDataRow, ForecastResultRow, AnalysisSummary, ModelConfig } from '../types';
import { Sparkles, Loader2, AlertCircle, TrendingUp, HelpCircle, FileText } from 'lucide-react';

interface AIAnalystCardProps {
  historicalData: SalesDataRow[];
  forecastData: ForecastResultRow[];
  summary: AnalysisSummary;
  config: ModelConfig;
}

// Simple, robust Markdown parser that compiles instantly and safely without external dependency risks
const formatMarkdownToReact = (text: string): React.ReactNode[] => {
  if (!text) return [];

  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();

    // 1. Double header bold markings or block headers
    if (trimmed.startsWith('###') || trimmed.startsWith('####')) {
      const headerText = trimmed.replace(/^#+\s*/, '');
      return (
        <h5 key={idx} className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mt-4 mb-2 first:mt-0 tracking-tight">
          {headerText}
        </h5>
      );
    }
    
    if (trimmed.startsWith('#') || trimmed.startsWith('##')) {
      const headerText = trimmed.replace(/^#+\s*/, '');
      return (
        <h4 key={idx} className="text-base font-extrabold text-indigo-700 dark:text-indigo-400 mt-6 mb-3 border-b border-zinc-100 dark:border-zinc-900 pb-1.5 first:mt-0 tracking-tight">
          {headerText}
        </h4>
      );
    }

    // 2. Unordered lists
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const listContent = trimmed.substring(2);
      return (
        <li key={idx} className="text-xs text-gray-600 dark:text-zinc-300 ml-5 list-disc mb-1.5 leading-relaxed">
          {parseInlineFormatting(listContent)}
        </li>
      );
    }

    // 3. Highlight cards or info alerts (sometimes formatted with > )
    if (trimmed.startsWith('> ')) {
      const quoteContent = trimmed.substring(2);
      return (
        <div key={idx} className="p-3 bg-zinc-50 dark:bg-zinc-900/50 border-l-[3px] border-indigo-500 rounded-r-md text-xs text-zinc-500 italic my-3">
          {parseInlineFormatting(quoteContent)}
        </div>
      );
    }

    // 4. Default Paragraph
    if (trimmed === '') {
      return <div key={idx} className="h-2" />;
    }

    return (
      <p key={idx} className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed mb-2.5">
        {parseInlineFormatting(trimmed)}
      </p>
    );
  });
};

// Parser for bold (**word**) and markers inside list elements or paragraphs
const parseInlineFormatting = (text: string): React.ReactNode => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const cleanWord = part.slice(2, -2);
      return (
        <strong key={i} className="font-bold text-zinc-900 dark:text-zinc-100 text-xs">
          {cleanWord}
        </strong>
      );
    }
    return part;
  });
};

export const AIAnalystCard: React.FC<AIAnalystCardProps> = ({
  historicalData,
  forecastData,
  summary,
  config
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<number>(0);

  // Dynamic progress steps to present engaging AI loading feedback
  const loadingSteps = [
    'Carregando histórico comercial de faturamento...',
    'Aplicando decomposição temporal de Fourier...',
    'Injetando constantes adaptativas do Prophet...',
    'Avaliando margens de desvios gaussianos...',
    'Consultando modelo cognitivo Gemini para relatório estratégico...',
    'Formatando recomendações finais de marketing, estoque e pricing...'
  ];

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingStep(prev => (prev + 1) % loadingSteps.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [loading]);

  const requestAIAnalysis = async () => {
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setLoadingStep(0);

    try {
      const response = await fetch('/api/forecast/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          historicalData,
          forecastData,
          summary,
          config
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Não foi possível completar o processamento com o Gemini.');
      }

      const data = await response.json();
      setAnalysis(data.analysis);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Serviço temporariamente indisponível. Confirme se configurou sua GEMINI_API_KEY no painel de Secrets.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-white dark:bg-zinc-950 p-6 border border-zinc-200 dark:border-zinc-900 rounded-xl space-y-5 text-left">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-500 fill-indigo-100 dark:fill-none" />
            Analista de IA Gemini (Consultor Estratégico)
          </h4>
          <p className="text-xs text-gray-400 mt-1">
            Gere relatórios automatizados de saneamento de dados, avaliação de riscos e direcionamentos.
          </p>
        </div>

        {!loading && (
          <button
            onClick={requestAIAnalysis}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm transition-all flex-shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Solicitar Parecer da IA
          </button>
        )}
      </div>

      {loading && (
        <div className="py-12 flex flex-col items-center justify-center space-y-4">
          <div className="relative flex items-center justify-center">
            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
            <Sparkles className="w-4 h-4 text-indigo-500 absolute animate-pulse" />
          </div>
          <div className="text-center space-y-1 max-w-sm">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Gerando Insights de Negócio...
            </span>
            <span className="block text-[11px] font-mono text-indigo-600 dark:text-indigo-400 animate-fade-in-out">
              {loadingSteps[loadingStep]}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 rounded-lg text-xs">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div className="space-y-1">
            <span className="block font-bold">Incompatibilidade na Geração do Parecer:</span>
            <p className="leading-relaxed">{error}</p>
            <p className="text-[10px] text-gray-400 mt-2">
              Nota: O analista inteligente de IA requer que você registre sua chave em <strong className="font-semibold text-zinc-700 dark:text-zinc-300">Settings &gt; Secrets</strong> com o nome de variável <strong className="font-mono text-zinc-800 dark:text-zinc-300">GEMINI_API_KEY</strong>.
            </p>
          </div>
        </div>
      )}

      {analysis && !loading && (
        <div className="mt-4 p-5 bg-zinc-50/50 dark:bg-zinc-900/25 border border-zinc-100 dark:border-zinc-900 rounded-xl max-h-[500px] overflow-y-auto space-y-1 prose prose-zinc dark:prose-invert">
          <div className="flex items-center gap-2 mb-4 bg-indigo-50 dark:bg-indigo-950/25 text-indigo-700 dark:text-indigo-400 px-3 py-2 rounded-lg border border-indigo-100/30">
            <FileText className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Parecer Técnico Emitido</span>
          </div>
          <div className="text-left font-sans text-xs">
            {formatMarkdownToReact(analysis)}
          </div>
        </div>
      )}

      {!analysis && !loading && !error && (
        <div className="p-8 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center">
          <TrendingUp className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
          <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Nenhum parecer ativo
          </span>
          <span className="block text-[11px] text-gray-400 mt-0.5 max-w-md mx-auto">
            Clique no botão acima para submeter a planilha histórica e os parâmetros configuráveis do Prophet ao consultor de IA.
          </span>
        </div>
      )}
    </div>
  );
};
