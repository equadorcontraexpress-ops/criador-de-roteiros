# ContentFlow Writer Studio - Versão Claude AI

Escritor de roteiros em lote adaptado para usar a API do Claude (Anthropic).

## 🔄 Principais Mudanças da Versão Gemini para Claude

### 1. **Configuração da API**
- **Antes (Gemini):**
  ```javascript
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
  ```

- **Agora (Claude):**
  ```javascript
  const url = `https://api.anthropic.com/v1/messages`;
  ```

### 2. **Headers da Requisição**
- **Antes (Gemini):**
  ```javascript
  headers: { 'Content-Type': 'application/json' }
  // API key na URL
  ```

- **Agora (Claude):**
  ```javascript
  headers: {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01'
  }
  ```

### 3. **Formato do Payload**
- **Antes (Gemini):**
  ```javascript
  {
    contents: [{ parts: [{ text: userPrompt }] }],
    systemInstruction: { parts: [{ text: systemInstruction }] },
    generationConfig: { temperature: 0.7, maxOutputTokens: 8192 }
  }
  ```

- **Agora (Claude):**
  ```javascript
  {
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 8192,
    system: systemInstruction,
    messages: [{ role: "user", content: userPrompt }],
    temperature: 0.7
  }
  ```

### 4. **Parsing da Resposta**
- **Antes (Gemini):**
  ```javascript
  data.candidates?.[0]?.content?.parts?.[0]?.text
  ```

- **Agora (Claude):**
  ```javascript
  data.content?.[0]?.text
  ```

### 5. **Modelo Utilizado**
- **Antes:** `gemini-2.5-flash-preview-09-2025`
- **Agora:** `claude-sonnet-4-5-20250929` (Claude Sonnet 4.5)

### 6. **Tratamento de Erros de Autenticação**
- Adicionado tratamento para status 401 (Unauthorized) além do 400 e 403

## 📋 Funcionalidades Mantidas

Todas as funcionalidades do código original foram preservadas:

- ✅ **Geração de Temas:** Com IA baseado em palavras-chave ou lista manual
- ✅ **Geração de Histórias em Lote:** Múltiplas histórias simultaneamente
- ✅ **Ponto de Vista:** Seleção entre 1ª pessoa (Eu) ou 3ª pessoa (Ele/Ela)
- ✅ **Histórias Longas:** Divisão automática em partes para textos extensos
- ✅ **Sistema de Retry:** 5 tentativas com backoff exponencial
- ✅ **Download Individual:** Baixar cada história separadamente
- ✅ **Download em Lote:** Baixar todas as histórias de uma vez
- ✅ **Console de Logs:** Acompanhamento em tempo real do processo
- ✅ **Interface Responsiva:** Design moderno com Tailwind CSS

## 🚀 Como Usar

1. **Configure a API Key:**
   ```javascript
   const apiKey = "sua-chave-anthropic-aqui";
   ```

2. **Execute o aplicativo React:**
   ```bash
   npm install
   npm start
   ```

3. **Fluxo de Trabalho:**
   - Escolha o ponto de vista (1ª ou 3ª pessoa)
   - Selecione o modo de entrada:
     - **Gerar com IA:** Digite palavras-chave e gere temas automaticamente
     - **Lista Manual:** Cole uma lista de temas prontos
   - Configure os parâmetros (quantidade de temas, caracteres por história)
   - Clique em "Gerar Temas" ou "Carregar Lista"
   - Selecione os temas desejados
   - Clique em "Escrever Histórias"
   - Baixe as histórias geradas

## 🔧 Configurações Avançadas

No objeto `CONFIG` você pode ajustar:

- `defaultBatchCount`: Quantidade padrão de temas a gerar (5)
- `defaultBatchCharCount`: Meta de caracteres por história (35.000)
- `maxCharPerRequest`: Máximo de caracteres por parte (12.000)
- `maxRetries`: Número de tentativas em caso de erro (5)
- `retryDelay`: Delay inicial entre tentativas em ms (2.000)
- `model`: Modelo do Claude a utilizar

## 📊 Comparação de Capacidades

| Característica | Gemini | Claude |
|---------------|--------|--------|
| Max Output Tokens | 8.192 | 8.192 |
| System Instructions | ✅ | ✅ |
| Temperature Control | ✅ | ✅ |
| Retry Logic | ✅ | ✅ |
| Streaming | ❌ (não implementado) | ❌ (não implementado) |

## ⚠️ Observações Importantes

1. **API Key:** Certifique-se de usar uma chave válida da Anthropic
2. **Rate Limits:** Respeite os limites de taxa da API do Claude
3. **Custos:** Monitore o uso para evitar custos inesperados
4. **Qualidade:** O Claude Sonnet 4.5 oferece excelente qualidade narrativa

## 🎯 Próximos Passos Recomendados

- [ ] Implementar streaming para visualização em tempo real
- [ ] Adicionar seleção de modelo (Haiku, Sonnet, Opus)
- [ ] Salvar histórias em banco de dados
- [ ] Exportar para outros formatos (PDF, DOCX)
- [ ] Adicionar edição de histórias geradas
- [ ] Implementar versionamento de histórias

## 📝 Licença

Este projeto é uma adaptação do código original para Gemini, agora utilizando a API do Claude da Anthropic.
