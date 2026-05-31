/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load local environment variables from .env if present
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize GoogleGenAI client (Server-Side Only!)
// Using recommendations from our gemini-api guidelines
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("A chave GEMINI_API_KEY não está configurada no painel de Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// -----------------------------------------------------------------------------
// API Endpoints
// -----------------------------------------------------------------------------

/**
 * Health check endpoint.
 */
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

/**
 * Analyzes the sales data and forecast outputs, producing strategic guidelines.
 */
app.post("/api/forecast/analyze", async (req, res) => {
  try {
    const { historicalData, forecastData, summary, config } = req.body;

    if (!historicalData || !Array.isArray(historicalData)) {
      res.status(400).json({ error: "Parâmetro 'historicalData' é obrigatório e deve ser uma lista." });
      return;
    }

    const ai = getGeminiClient();

    // Format historical data and forecast highlights to keep prompt lightweight
    const histSummary = historicalData.slice(-18).map((d: any) => `- ${d.date}: R$ ${d.sales.toLocaleString('pt-BR')}`).join("\n");
    const forecastSummary = forecastData.filter((d: any) => d.isForecast).map((d: any) => `- ${d.date}: Projeção R$ ${d.yhat.toLocaleString('pt-BR')} (Margem: R$ ${d.yhat_lower.toLocaleString('pt-BR')} - R$ ${d.yhat_upper.toLocaleString('pt-BR')})`).join("\n");

    const promptMessage = `
Você é uma inteligência de elite em ciência de dados e consultoria de negócios, especializada em modelos preditivos de séries temporais como o Prophet (do Meta/Facebook) e análise de dados com Pandas.

O usuário configurou um modelo de previsão de vendas aditivo para analisar o histórico de vendas. Com base nos dados e no resultado do modelo, forneça um parecer consolidado e estratégico em Português do Brasil.

--- PARÂMETROS DO MODELO PROPHET ---
- Horizonte de Projeção: ${config.horizonMonths} meses futuros
- Intervalo de Confiança: ${config.confidenceInterval}%
- Sensibilidade de Pontos de Mutação (Changepoints): ${config.changepointSensitivity} (escala de 0.1 a 1.0)
- Sazonalidade Anual Ativa: ${config.enableYearly ? "Sim" : "Não"}
- Sazonalidade Mensal Ativa: ${config.enableMonthly ? "Sim" : "Não"}
- Sazonalidade Semanal Ativa: ${config.enableWeekly ? "Sim" : "Não"}
- Tendência Geral Detectada pelo Modelo: ${summary.trendDirection}
- R² (Aderência do Modelo): ${summary.r2Score}
- Taxa de Crescimento Histórico (Primeiro vs Último Período): ${summary.growthPercentage}%

--- HISTÓRICO DE VENDAS RECENTE (Amostra de até 18 meses) ---
${histSummary}

--- PROJEÇÕES DO MODELO PROPHET ---
${forecastSummary}

Por favor, elabore um parecer executivo estruturado exatamente nos seguintes tópicos:

1. 📊 **Diagnóstico de Tendência e Sinal de R²**: Avalie a força da tendência (${summary.trendDirection}) com base no score R² (${summary.r2Score}). Explique se o modelo está bem ajustado ou se existe alta volatilidade residual.
2. 🔄 **Análise Sazonal Recorrente**: Comente sobre as sazonalidades ativas. Identifique os picos sazonais mais prováveis para o ano e explique a utilidade dessas janelas.
3. ⚠️ **Aviso de Margens de Risco**: Avalie o intervalo de confiança de ${config.confidenceInterval}%. Alerte sobre os desvios de risco nas estimativas superiores e inferiores, destacando o pior e o melhor cenário projetado.
4. 💡 **Estratégia e Recomendações Acionáveis**: Forneça de 3 a 4 recomendações práticas de negócios baseadas na projeção (ajustes de estoque, otimização de promoções, contratações de suporte ou escala e planejamento de receita).

Use linguagem objetiva, elegante e corporativa. Responda em Markdown limpo e amigável.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptMessage,
      config: {
        systemInstruction: "Você é um consultor líder em ciência de dados aplicados a vendas corporativas e inteligência comercial.",
        temperature: 0.7,
      },
    });

    res.json({ analysis: response.text });
  } catch (error: any) {
    console.error("Erro na API de análise preditiva:", error);
    res.status(500).json({ error: error.message || "Erro desconhecido ao processar previsão." });
  }
});

// -----------------------------------------------------------------------------
// Vite or Production Static Serving Integration
// -----------------------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express] Servidor ativo em http://localhost:${PORT}`);
  });
}

startServer();
