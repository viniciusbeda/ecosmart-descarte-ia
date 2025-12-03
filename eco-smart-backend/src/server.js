// src/server.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

// Middlewares
app.use(cors());
app.use(express.json());

// Rota de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'API EcoSmart Descarte (Groq) está rodando.',
    timestamp: new Date().toISOString(),
  });
});

// Função auxiliar: monta o prompt para a IA
function buildPrompt(descricao) {
  return `
Você é um assistente de sustentabilidade especializado em descarte correto de resíduos.

TAREFA:
Dado um texto descrevendo um resíduo, você deve:
1. Identificar o tipo de resíduo.
2. Dizer se é reciclável ou não.
3. Indicar em qual lixeira ou ponto de descarte ele deve ser colocado.
4. Dar orientações de preparo para descarte (ex: lavar, secar, separar, embalagens específicas).
5. Dar uma dica educativa curta sobre o impacto ambiental e boas práticas.

FORMATO DA RESPOSTA (OBRIGATÓRIO, EM JSON VÁLIDO):
{
  "tipoResiduo": "...",
  "reciclavel": true ou false,
  "lixeiraIndicada": "...",
  "orientacoes": "...",
  "conteudoEducativo": "..."
}

Exemplos rápidos:
- "pilhas usadas" -> ponto de coleta específico para pilhas e baterias.
- "óleo de cozinha usado" -> armazenar em garrafa PET e levar a ponto de coleta de óleo.
- "garrafa PET com refrigerante" -> esvaziar, lavar, secar e enviar para lixeira de plástico reciclável.

Agora, analise o seguinte resíduo descrito pelo usuário e responda SOMENTE com o JSON:

Descrição do resíduo: "${descricao}"
`;
}

// Rota principal da IA
app.post('/api/descarte', async (req, res) => {
  try {
    const { descricao } = req.body;

    if (!descricao || descricao.trim().length < 3) {
      return res.status(400).json({
        error:
          'A descrição do resíduo é obrigatória e deve conter ao menos 3 caracteres.',
      });
    }

    if (!GROQ_API_KEY) {
      return res.status(500).json({
        error:
          'Chave de API da Groq não configurada. Defina GROQ_API_KEY no arquivo .env.',
      });
    }

    const prompt = buildPrompt(descricao);

    // Chamada à API da Groq (compatível com o formato da OpenAI)
    const response = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content:
              'Você é um especialista em descarte sustentável de resíduos.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
      },
    );

    const rawText = response.data.choices?.[0]?.message?.content?.trim();
    console.log('Resposta bruta da IA:', rawText);

    let jsonResposta;

    try {
      jsonResposta = JSON.parse(rawText);
    } catch (e) {
      // Se vier texto com markdown ou algo além do JSON, tentamos limpar
      const possibleJson = rawText?.match(/\{[\s\S]*\}/);
      if (possibleJson) {
        try {
          jsonResposta = JSON.parse(possibleJson[0]);
        } catch (err) {
          return res.status(500).json({
            error: 'Falha ao interpretar resposta da IA (JSON inválido).',
            detalhe: rawText,
          });
        }
      } else {
        return res.status(500).json({
          error: 'Falha ao interpretar resposta da IA.',
          detalhe: rawText,
        });
      }
    }

    return res.json({
      descricaoUsuario: descricao,
      ...jsonResposta,
    });
  } catch (error) {
    console.error(
      'Erro na rota /api/descarte:',
      error?.response?.data || error.message,
    );

    return res.status(500).json({
      error: 'Erro ao processar o pedido de descarte.',
      detalhe: error?.response?.data || error.message,
    });
  }
});

// Sobe o servidor
app.listen(PORT, () => {
  console.log(`🚀 EcoSmart Backend (Groq) rodando na porta ${PORT}`);
});
