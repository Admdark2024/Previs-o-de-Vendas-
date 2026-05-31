/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DatasetModel, SalesDataRow } from '../types';

// Helper to generate a sequence of monthly dates for any year
function generateMonthlyDate(year: number, monthZeroIndexed: number, day: number): string {
  const mStr = String(monthZeroIndexed + 1).padStart(2, '0');
  const dStr = String(day).padStart(2, '0');
  return `${year}-${mStr}-${dStr}`;
}

// 1. Retail Dataset (Fashion) - High Christmas and Mother's Day peaks, steady positive trend
const retailHistorical: SalesDataRow[] = [
  { date: '2023-01-01', sales: 42000, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2023-02-01', sales: 38200, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2023-03-01', sales: 49500, category: 'Calçados', channel: 'E-commerce' },
  { date: '2023-04-01', sales: 54100, category: 'Calçados', channel: 'Loja Física' },
  { date: '2023-05-01', sales: 78900, category: 'Vestuário', channel: 'E-commerce' }, // Mothers Day Peak
  { date: '2023-06-01', sales: 61000, category: 'Acessórios', channel: 'Loja Física' },
  { date: '2023-07-01', sales: 58000, category: 'Vestuário', channel: 'E-commerce' },
  { date: '2023-08-01', sales: 63400, category: 'Calçados', channel: 'Loja Física' },
  { date: '2023-09-01', sales: 59000, category: 'Acessórios', channel: 'E-commerce' },
  { date: '2023-10-01', sales: 67200, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2023-11-01', sales: 75500, category: 'Calçados', channel: 'E-commerce' },
  { date: '2023-12-01', sales: 118400, category: 'Vestuário', channel: 'E-commerce' }, // Holiday Peak
  
  { date: '2024-01-01', sales: 48500, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2024-02-01', sales: 44200, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2024-03-01', sales: 56000, category: 'Calçados', channel: 'E-commerce' },
  { date: '2024-04-01', sales: 62400, category: 'Calçados', channel: 'Loja Física' },
  { date: '2024-05-01', sales: 91200, category: 'Vestuário', channel: 'E-commerce' }, // Mothers Day Peak
  { date: '2024-06-01', sales: 70100, category: 'Acessórios', channel: 'Loja Física' },
  { date: '2024-07-01', sales: 68300, category: 'Vestuário', channel: 'E-commerce' },
  { date: '2024-08-01', sales: 73800, category: 'Calçados', channel: 'Loja Física' },
  { date: '2024-09-01', sales: 69900, category: 'Acessórios', channel: 'E-commerce' },
  { date: '2024-10-01', sales: 79200, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2024-11-01', sales: 88400, category: 'Calçados', channel: 'E-commerce' },
  { date: '2024-12-01', sales: 139500, category: 'Vestuário', channel: 'E-commerce' }, // Holiday Peak
  
  { date: '2025-01-01', sales: 57200, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2025-02-01', sales: 53100, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2025-03-01', sales: 68400, category: 'Calçados', channel: 'E-commerce' },
  { date: '2025-04-01', sales: 74900, category: 'Calçados', channel: 'Loja Física' },
  { date: '2025-05-01', sales: 108200, category: 'Vestuário', channel: 'E-commerce' }, // Mothers Day Peak
  { date: '2025-06-01', sales: 82400, category: 'Acessórios', channel: 'Loja Física' },
  { date: '2025-07-01', sales: 79800, category: 'Vestuário', channel: 'E-commerce' },
  { date: '2025-08-01', sales: 86500, category: 'Calçados', channel: 'Loja Física' },
  { date: '2025-09-01', sales: 81200, category: 'Acessórios', channel: 'E-commerce' },
  { date: '2025-10-01', sales: 92400, category: 'Vestuário', channel: 'Loja Física' },
  { date: '2025-11-01', sales: 104200, category: 'Calçados', channel: 'E-commerce' },
  { date: '2025-12-01', sales: 164000, category: 'Vestuário', channel: 'E-commerce' }, // Holiday Peak
];

// 2. SaaS Dataset - Compounding linear growth, low seasonal variations (small end of year slowdown)
const saasHistorical: SalesDataRow[] = [
  { date: '2023-01-01', sales: 120000, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2023-02-01', sales: 123500, category: 'Professional', channel: 'Venda Geral' },
  { date: '2023-03-01', sales: 128900, category: 'Professional', channel: 'Venda Geral' },
  { date: '2023-04-01', sales: 133200, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2023-05-01', sales: 137800, category: 'Team', channel: 'Venda Geral' },
  { date: '2023-06-01', sales: 141200, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2023-07-01', sales: 143500, category: 'Team', channel: 'Venda Geral' }, // Summer slowdown
  { date: '2023-08-01', sales: 147500, category: 'Professional', channel: 'Venda Geral' },
  { date: '2023-09-01', sales: 153000, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2023-10-01', sales: 159400, category: 'Professional', channel: 'Venda Geral' },
  { date: '2023-11-01', sales: 165800, category: 'Team', channel: 'Venda Geral' },
  { date: '2023-12-01', sales: 161200, category: 'Enterprise', channel: 'Venda Geral' }, // Christmas slowdown
  
  { date: '2024-01-01', sales: 172000, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2024-02-01', sales: 178500, category: 'Professional', channel: 'Venda Geral' },
  { date: '2024-03-01', sales: 184000, category: 'Professional', channel: 'Venda Geral' },
  { date: '2024-04-01', sales: 191200, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2024-05-01', sales: 196800, category: 'Team', channel: 'Venda Geral' },
  { date: '2024-06-01', sales: 202400, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2024-07-01', sales: 204500, category: 'Team', channel: 'Venda Geral' },
  { date: '2024-08-01', sales: 211000, category: 'Professional', channel: 'Venda Geral' },
  { date: '2024-09-01', sales: 219500, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2024-10-01', sales: 226800, category: 'Professional', channel: 'Venda Geral' },
  { date: '2024-11-01', sales: 234200, category: 'Team', channel: 'Venda Geral' },
  { date: '2024-12-01', sales: 228900, category: 'Enterprise', channel: 'Venda Geral' },
  
  { date: '2025-01-01', sales: 242000, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2025-02-01', sales: 249800, category: 'Professional', channel: 'Venda Geral' },
  { date: '2025-03-01', sales: 257000, category: 'Professional', channel: 'Venda Geral' },
  { date: '2025-04-01', sales: 265200, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2025-05-01', sales: 272400, category: 'Team', channel: 'Venda Geral' },
  { date: '2025-06-01', sales: 280100, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2025-07-01', sales: 281500, category: 'Team', channel: 'Venda Geral' },
  { date: '2025-08-01', sales: 290200, category: 'Professional', channel: 'Venda Geral' },
  { date: '2025-09-01', sales: 299800, category: 'Enterprise', channel: 'Venda Geral' },
  { date: '2025-10-01', sales: 308900, category: 'Professional', channel: 'Venda Geral' },
  { date: '2025-11-01', sales: 318400, category: 'Team', channel: 'Venda Geral' },
  { date: '2025-12-01', sales: 311000, category: 'Enterprise', channel: 'Venda Geral' },
];

// 3. Climate / AC Sales Custom Dataset - Extreme summer spikes, and zero winter sales
const weatherDrivenHistorical: SalesDataRow[] = [
  { date: '2023-01-01', sales: 145000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2023-02-01', sales: 130000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2023-03-01', sales: 88000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2023-04-01', sales: 42000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2023-05-01', sales: 25000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2023-06-01', sales: 15000, category: 'Acessórios', channel: 'Distribuidor' }, // Winter trough
  { date: '2023-07-01', sales: 18000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2023-08-01', sales: 29000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2023-09-01', sales: 55000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2023-10-01', sales: 94000, category: 'split AC', channel: 'Distribuidor' },
  { date: '2023-11-01', sales: 138000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2023-12-01', sales: 185000, category: 'Split AC', channel: 'Distribuidor' }, // Summer peak
  
  { date: '2024-01-01', sales: 162000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2024-02-01', sales: 148000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2024-03-01', sales: 94000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2024-04-01', sales: 48000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2024-05-01', sales: 28000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2024-06-01', sales: 18000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2024-07-01', sales: 22000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2024-08-01', sales: 34000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2024-09-01', sales: 64000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2024-10-01', sales: 108000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2024-11-01', sales: 154000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2024-12-01', sales: 210000, category: 'Split AC', channel: 'Distribuidor' },
  
  { date: '2025-01-01', sales: 184000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2025-02-01', sales: 169000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2025-03-01', sales: 112000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2025-04-01', sales: 54000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2025-05-01', sales: 31000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2025-06-01', sales: 22000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2025-07-01', sales: 27000, category: 'Split AC', channel: 'Varejo Direto' },
  { date: '2025-08-01', sales: 41000, category: 'Acessórios', channel: 'Distribuidor' },
  { date: '2025-09-01', sales: 78000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2025-10-01', sales: 125000, category: 'Split AC', channel: 'Distribuidor' },
  { date: '2025-11-01', sales: 179000, category: 'Portátil', channel: 'Varejo Direto' },
  { date: '2025-12-01', sales: 242000, category: 'Split AC', channel: 'Distribuidor' },
];

export const sampleDatasets: DatasetModel[] = [
  {
    id: 'retail',
    name: 'Varejo - Moda & Vestuário',
    description: 'Histórico de vendas com comportamento de varejo de roupas. Apresenta picos expressivos no Dia das Mães (Maio) e Natal (Dezembro), além de crescimento orgânico consistente de ~20%.',
    currency: 'R$',
    data: retailHistorical
  },
  {
    id: 'saas',
    name: 'SaaS B2B - Assinaturas Corporativas',
    description: 'Faturamento de assinaturas de software empresarial. Crescimento exponencial estável baseado em receitas recorrentes. Sazonalidade nula, exceto por desacelerações de fechamento de contratos em Julho (férias de verão) e Dezembro.',
    currency: 'R$',
    data: saasHistorical
  },
  {
    id: 'climate',
    name: 'E-commerce - Equipamentos de Climatização (AC)',
    description: 'Vendas de aparelhos de ar-condicionado. Dependência climática drástica com picos astronômicos nos meses de verão (Novembro a Fevereiro) e volumes residenciais mínimos no inverno (Junho/Julho).',
    currency: 'R$',
    data: weatherDrivenHistorical
  }
];
