/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { SalesDataRow } from '../types';
import { Upload, FileSpreadsheet, AlertTriangle, CheckCircle, Download } from 'lucide-react';

interface DataImporterProps {
  onDataImported: (data: SalesDataRow[]) => void;
  currentCount: number;
}

export const DataImporter: React.FC<DataImporterProps> = ({ onDataImported, currentCount }) => {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Download template helper
  const downloadTemplate = () => {
    const csvContent = 
      "data,vendas,categoria,canal\n" +
      "2025-01-01,75000,Premium,Direct\n" +
      "2025-02-01,68000,Standard,Partner\n" +
      "2025-03-01,89000,Premium,Direct\n" +
      "2025-04-01,95000,Standard,Direct\n" +
      "2025-05-01,118000,Premium,Partner\n" +
      "2025-06-01,91000,Standard,Partner\n" +
      "2025-07-01,88000,Premium,Direct\n";

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "modelo_vendas_prophet.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseAndValidateCSV = (text: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const lines = text.split(/\r?\n/);
    if (lines.length < 2) {
      setErrorMsg("O arquivo está vazio ou contém registros insuficientes.");
      return;
    }

    // Check header column keys
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    
    // Auto-detect columns indexes
    let dateIdx = headers.findIndex(h => h.includes('dat') || h.includes('time') || h.includes('period'));
    let salesIdx = headers.findIndex(h => h.includes('vend') || h.includes('sal') || h.includes('receit') || h.includes('valor'));
    let categoryIdx = headers.findIndex(h => h.includes('cat'));
    let channelIdx = headers.findIndex(h => h.includes('can') || h.includes('chan'));

    // Fallbacks if no exact header matches
    if (dateIdx === -1) dateIdx = 0;
    if (salesIdx === -1) salesIdx = 1;

    const parsedRows: SalesDataRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = line.split(',');
      const dateVal = cols[dateIdx]?.trim();
      const salesValStr = cols[salesIdx]?.trim();

      if (!dateVal || !salesValStr) {
        continue;
      }

      // Basic regex check for YYYY-MM-DD or similar date schemas
      const dateCheck = new Date(dateVal);
      if (isNaN(dateCheck.getTime())) {
        setErrorMsg(`Linha ${i + 1}: Data '${dateVal}' inválida. Use o formato AAAA-MM-DD.`);
        return;
      }

      const salesNum = parseFloat(salesValStr.replace(/[^\d.]/g, ''));
      if (isNaN(salesNum)) {
        setErrorMsg(`Linha ${i + 1}: Faturamento '${salesValStr}' não é um valor numérico válido.`);
        return;
      }

      parsedRows.push({
        date: dateVal,
        sales: salesNum,
        category: categoryIdx !== -1 ? cols[categoryIdx]?.trim() : 'Geral',
        channel: channelIdx !== -1 ? cols[channelIdx]?.trim() : 'Físico'
      });
    }

    if (parsedRows.length < 3) {
      setErrorMsg("Sua planilha deve conter pelo menos 3 linhas de vendas históricas.");
      return;
    }

    // Sort ascending
    parsedRows.sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    onDataImported(parsedRows);
    setSuccessMsg(`Sucesso! ${parsedRows.length} registros foram importados e validados no modelo de tendências.`);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          parseAndValidateCSV(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          parseAndValidateCSV(event.target.result as string);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="w-full bg-white dark:bg-zinc-950 p-6 border border-zinc-200 dark:border-zinc-900 rounded-xl space-y-6">
      <div>
        <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Como Funciona a Importação?</h4>
        <p className="text-xs text-gray-400 mt-1">
          O modelo preditivo Prophet opera por ajuste de data e valor. Certifique-se de que seu arquivo CSV possua pelo menos uma coluna temporal (data) e uma numérica (vendas ou receitas).
        </p>
      </div>

      <div
        className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/20 dark:bg-zinc-900'
            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 hover:bg-zinc-50/50'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept=".csv"
          onChange={handleFileInputChange}
        />
        <Upload className="w-10 h-10 text-indigo-500 mb-3" />
        <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          Arraste e solte seu arquivo CSV de vendas aqui
        </span>
        <span className="text-[10px] text-gray-400 mt-1">
          Ou clique para procurar em seus diretórios locais
        </span>
        <span className="text-[9px] font-mono text-zinc-400 bg-zinc-100 dark:bg-zinc-900 px-2 py-1 rounded mt-4">
          Esquema: data (AAAA-MM-DD), vendas (numérico), [categoria, canal]
        </span>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/20 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 rounded-lg text-xs">
          <AlertTriangle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Erro de validação:</span> {errorMsg}
          </div>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 p-3.5 bg-green-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-green-100 dark:border-emerald-900/50 rounded-lg text-xs">
          <CheckCircle className="w-4.5 h-4.5 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Sucesso:</span> {successMsg}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-zinc-50 dark:bg-zinc-900 p-4 rounded-xl border border-zinc-100 dark:border-zinc-900">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
          <div className="text-left">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Precisa de ajuda com a formatação?
            </span>
            <span className="block text-[10px] text-gray-400 mt-0.5">
              Baixe nossas diretrizes pré-formatadas para guiar seu preenchimento.
            </span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadTemplate();
          }}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-700 hover:border-zinc-300 rounded-lg transition-all shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          Baixar Modelo CSV
        </button>
      </div>
    </div>
  );
};
