import React, { useState, useEffect, useRef } from 'react';
import { Download, Settings, FileText, CheckCircle, AlertCircle, Loader2, Globe, Shuffle, Layers, List, User, RefreshCw, Upload } from 'lucide-react';

// --- CONFIGURAÇÃO DA API ANTHROPIC (CLAUDE) ---
const apiKey = ""; // A chave será injetada pelo ambiente de execução

// --- CONSTANTES E PROMPTS ---
const CONFIG = {
  defaultBatchCount: 5,
  defaultBatchCharCount: 35000,
  maxCharPerRequest: 12000,
  maxRetries: 5,
  retryDelay: 2000,
  anthropicVersion: "2023-06-01",
  model: "claude-sonnet-4-5-20250929" // Modelo Claude Sonnet 4.5
};

const PROMPTS = {
  gerador_temas_system: `Você é um gerador de temas/premissas. Crie temas de histórias curtos e interessantes baseados apenas nas palavras-chave.
  Retorne APENAS uma lista numerada. Sem enrolação.`,

  escritor_simples_system: `Você é um contador de histórias profissional. Sua missão é escrever histórias longas e completas.

  REGRAS DE ESTILO:
  1. Escreva como se estivesse contando a história ao vivo para uma plateia atenta.
  2. Use vocabulário simples, popular e acessível. Evite termos rebuscados.
  3. A narrativa deve ser fluida, como uma conversa emocionante.

  REGRA DE OURO (FORMATO):
  - Entregue APENAS o texto da história.
  - NÃO coloque títulos, capítulos, asteriscos ou introduções do tipo "Claro, aqui vai".
  - Comece a história imediatamente.`
};

export default function App() {
  // --- STATE ---
  const [logs, setLogs] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("console");
  const [apiKeyError, setApiKeyError] = useState(false);

  const [pov, setPov] = useState("primeira"); // 'primeira' (Eu) ou 'terceira' (Ele/Ela)

  // Controle de Modo de Entrada
  const [inputMode, setInputMode] = useState("keywords"); // 'keywords' ou 'manual'

  // Inputs
  const [batchKeywords, setBatchKeywords] = useState("");
  const [manualThemesInput, setManualThemesInput] = useState("");

  const [batchThemeCount, setBatchThemeCount] = useState(CONFIG.defaultBatchCount);
  const [batchCharLimit, setBatchCharLimit] = useState(CONFIG.defaultBatchCharCount);
  const [generatedThemes, setGeneratedThemes] = useState([]);
  const [batchStories, setBatchStories] = useState([]);

  // Refs
  const consoleEndRef = useRef(null);

  // --- UTILS ---
  const addLog = (message, type = "info") => {
    const time = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    setLogs(prev => [...prev, { time, message, type }]);
  };

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const sanitizeFilename = (text) => {
    return text
      .replace(/[^a-z0-9áéíóúâêîôûãõç\s_-]/gi, '')
      .trim()
      .replace(/\s+/g, '_')
      .substring(0, 40);
  };

  const downloadText = (text, filename) => {
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }, 100);
  };

  const downloadStory = (story) => {
    if (!story.content) return;
    const safeTheme = sanitizeFilename(story.theme);
    const filename = `Historia_${story.id + 1}_${safeTheme}.txt`;
    downloadText(story.content, filename);
  };

  const downloadAllStories = async () => {
    const doneStories = batchStories.filter(s => s.status === 'done');
    if (doneStories.length === 0) return;

    addLog(`Iniciando download de ${doneStories.length} arquivos...`, "info");

    for (let i = 0; i < doneStories.length; i++) {
        downloadStory(doneStories[i]);
        await new Promise(r => setTimeout(r, 800));
    }
  };

  const getPovInstruction = () => {
    if (pov === 'primeira') {
      return "PONTO DE VISTA: Primeira Pessoa (Eu). O protagonista conta a própria história. Use 'Eu fiz', 'Eu senti', 'Eu vi'.";
    } else {
      return "PONTO DE VISTA: Terceira Pessoa (Ele/Ela). Um narrador conta a história do protagonista. Use 'Ele fez', 'Ela sentiu', 'Eles viram'.";
    }
  };

  // --- API CALL COM RETRY (ADAPTADA PARA CLAUDE) ---
  const callClaude = async (userPrompt, systemInstruction) => {
    const url = `https://api.anthropic.com/v1/messages`;
    const payload = {
      model: CONFIG.model,
      max_tokens: 8192,
      system: systemInstruction,
      messages: [
        {
          role: "user",
          content: userPrompt
        }
      ],
      temperature: 0.7
    };

    let attempts = 0;

    while (attempts < CONFIG.maxRetries) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'x-api-key': apiKey,
                  'anthropic-version': CONFIG.anthropicVersion
                },
                body: JSON.stringify(payload)
            });

            if (response.status === 429 || response.status >= 500) {
                throw new Error(`Erro temporário HTTP ${response.status}`);
            }

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.error?.message || response.statusText;

                if (response.status === 400 || response.status === 401 || response.status === 403) {
                     setApiKeyError(true);
                     throw new Error(`Erro Fatal API (${response.status}): ${errorMessage}`);
                }

                throw new Error(`HTTP ${response.status} - ${errorMessage}`);
            }

            const data = await response.json();
            // Adaptar parsing para formato Claude
            return data.content?.[0]?.text || null;

        } catch (error) {
            attempts++;
            if (error.message.includes("Fatal")) throw error;
            if (attempts === CONFIG.maxRetries) throw new Error(`Falha após ${CONFIG.maxRetries} tentativas: ${error.message}`);

            const waitTime = CONFIG.retryDelay * Math.pow(2, attempts - 1);
            console.warn(`Tentativa ${attempts} falhou. Tentando novamente em ${waitTime/1000}s...`);
            await new Promise(r => setTimeout(r, waitTime));
        }
    }
  };

  // --- LÓGICA DE GERAÇÃO ---

  const generateBatchThemes = async () => {
    if (!batchKeywords.trim()) return alert("Insira palavras-chave.");
    setIsProcessing(true);
    setActiveTab("console");
    setGeneratedThemes([]);
    setBatchStories([]);
    addLog("--- Gerando Temas com Claude AI ---", "info");

    const prompt = `Gere uma lista de ${batchThemeCount} temas de história curtos, criativos e variados baseados nestas palavras-chave: "${batchKeywords}".
    Retorne apenas a lista, um por linha.`;

    try {
      const result = await callClaude(prompt, PROMPTS.gerador_temas_system);
      if (result) {
        const lines = result.split('\n').filter(line => line.trim().length > 0);
        const themesObj = lines.map((line, idx) => ({
          id: idx,
          text: line.replace(/^\d+[\.\)]\s*/, '').trim(),
          selected: true
        }));
        setGeneratedThemes(themesObj);
        addLog(`${themesObj.length} temas gerados.`, "success");
        setActiveTab("batch_selection");
      }
    } catch (e) {
      addLog(`Erro ao gerar temas: ${e.message}`, "error");
    }
    setIsProcessing(false);
  };

  const processManualThemes = () => {
    if (!manualThemesInput.trim()) return alert("Insira a lista de temas (um por linha).");

    // Processa a lista manual
    const lines = manualThemesInput.split('\n').filter(line => line.trim().length > 0);

    if (lines.length === 0) return alert("Nenhum tema válido encontrado.");

    const themesObj = lines.map((line, idx) => ({
        id: idx,
        text: line.trim().replace(/^\d+[\.\)]\s*/, ''), // Remove numeração se o usuário colar lista numerada
        selected: true
    }));

    setGeneratedThemes(themesObj);
    setBatchStories([]); // Reseta histórias antigas
    addLog(`${themesObj.length} temas carregados manualmente.`, "success");
    setActiveTab("batch_selection");
  };

  const toggleThemeSelection = (id) => {
    setGeneratedThemes(prev => prev.map(t => t.id === id ? { ...t, selected: !t.selected } : t));
  };

  const generateBatchStories = async () => {
    const selectedThemes = generatedThemes.filter(t => t.selected);
    if (selectedThemes.length === 0) return alert("Selecione pelo menos um tema.");

    setIsProcessing(true);
    setActiveTab("batch_results");

    const initialStories = selectedThemes.map(t => ({
      id: t.id,
      theme: t.text,
      content: "",
      status: "waiting",
      progress: ""
    }));
    setBatchStories(initialStories);

    addLog(`--- Iniciando Geração de ${selectedThemes.length} Histórias com Claude ---`, "info");
    addLog(`Meta por história: ${batchCharLimit} caracteres.`, "warning");

    const partsNeeded = Math.ceil(batchCharLimit / CONFIG.maxCharPerRequest);
    const charsPerPart = Math.ceil(batchCharLimit / partsNeeded);

    const promises = selectedThemes.map(async (themeItem, index) => {
      let fullContent = "";

      try {
        for (let part = 1; part <= partsNeeded; part++) {
            setBatchStories(prev => prev.map(s => s.id === themeItem.id ? {
                ...s,
                status: "loading",
                progress: `Parte ${part}/${partsNeeded}...`
            } : s));

            let prompt = "";

            if (partsNeeded === 1) {
                prompt = `Escreva uma história completa sobre: "${themeItem.text}".

                REGRAS:
                1. ${getPovInstruction()}
                2. Vocabulário simples, estilo "contação de histórias ao vivo".
                3. Tamanho aproximado: ${batchCharLimit} caracteres.

                IMPORTANTE: Retorne APENAS o texto da história. Sem títulos ou comentários.`;
            } else {
                const isFirst = part === 1;
                const isLast = part === partsNeeded;

                prompt = `Estamos escrevendo uma história LONGA (${batchCharLimit} caracteres) sobre: "${themeItem.text}".

                Esta é a PARTE ${part} de ${partsNeeded}.
                Meta desta parte: ~${charsPerPart} caracteres.

                CONTEXTO DE ESTILO:
                - ${getPovInstruction()}
                - Estilo: Contação de história ao vivo, linguagem simples.

                ${isFirst ? "INSTRUÇÃO: Escreva o INÍCIO. Comece direto na narração." : ""}

                ${!isFirst ? `
                --- HISTÓRIA ATÉ AGORA (LEIA COM ATENÇÃO PARA MANTER A MEMÓRIA) ---
                ${fullContent}
                -------------------------------------------------------------------
                IMPORTANTE: Mantenha RIGOROSAMENTE a consistência dos nomes dos personagens e eventos narrados acima.
                ` : ""}

                ${!isFirst && !isLast ? `INSTRUÇÃO DE CONTINUIDADE: Escreva o MEIO/DESENVOLVIMENTO. Continue a história fluidamente de onde parou.` : ""}
                ${isLast ? `INSTRUÇÃO: Escreva o FINAL. Encerre a trama de forma satisfatória.` : ""}

                NÃO use títulos, "Parte X" ou introduções. Apenas a história.`;
            }

            const partContent = await callClaude(prompt, PROMPTS.escritor_simples_system);

            if (partContent) {
                fullContent += (fullContent ? "\n\n" : "") + partContent;
                setBatchStories(prev => prev.map(s => s.id === themeItem.id ? { ...s, content: fullContent } : s));
            } else {
                throw new Error(`Retorno vazio na parte ${part}`);
            }
        }

        setBatchStories(prev => prev.map(s => s.id === themeItem.id ? {
            ...s,
            content: fullContent,
            status: "done",
            progress: "Concluído"
        } : s));
        addLog(`História ${index + 1} finalizada (${fullContent.length} chars).`, "success");

      } catch (e) {
        setBatchStories(prev => prev.map(s => s.id === themeItem.id ? {
            ...s,
            status: "error",
            progress: "Erro (após tentativas)"
        } : s));
        addLog(`Erro na história ${index + 1}: ${e.message}`, "error");
      }
    });

    await Promise.all(promises);
    addLog("Lote de histórias finalizado!", "success");
    setIsProcessing(false);
  };

  // --- RENDER HELPERS ---
  const getTabClass = (tabName) => {
    const base = "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ";
    return activeTab === tabName
      ? base + "border-blue-500 text-blue-400 bg-slate-800/50"
      : base + "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30";
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 bg-slate-900 flex items-center px-6 justify-between flex-shrink-0 shadow-md z-10">
        <div className="flex items-center gap-3">
          <Globe className="text-indigo-500 w-6 h-6" />
          <div>
            <h1 className="font-bold text-lg tracking-wide text-slate-100">ContentFlow Writer Studio</h1>
            <div className="text-xs text-slate-500 flex items-center gap-2">
               Modo Geração em Lote | Powered by Claude AI
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">

        {/* Left Sidebar - Config */}
        <aside className="w-96 bg-slate-900/50 border-r border-slate-800 flex flex-col p-5 gap-6 overflow-y-auto custom-scrollbar">

          {/* SELETOR DE PONTO DE VISTA */}
          <div className="space-y-3 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm uppercase tracking-wider">
               <User className="w-4 h-4" /> Ponto de Vista
            </div>
            <div className="grid grid-cols-2 gap-2">
               <button
                  onClick={() => setPov('primeira')}
                  className={`py-2 px-3 rounded border text-xs font-medium transition-all ${pov === 'primeira' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
               >
                  Eu (1ª Pessoa)
               </button>
               <button
                  onClick={() => setPov('terceira')}
                  className={`py-2 px-3 rounded border text-xs font-medium transition-all ${pov === 'terceira' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'}`}
               >
                  Ele (3ª Pessoa)
               </button>
            </div>
            <p className="text-[10px] text-slate-500 italic">
               {pov === 'primeira' ? '"Eu estava lá e vi tudo..."' : '"Ele estava lá e viu tudo..."'}
            </p>
          </div>

          {/* CONFIGURAÇÃO DO LOTE COM ABAS (IA vs MANUAL) */}
          <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm uppercase tracking-wider">
                    <List className="w-4 h-4" /> 1. Fonte dos Temas
                </div>
              </div>

              {/* Toggle de Modo */}
              <div className="flex bg-slate-900 p-1 rounded-lg border border-slate-700">
                  <button
                    onClick={() => setInputMode('keywords')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded transition-all ${inputMode === 'keywords' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    Gerar com IA
                  </button>
                  <button
                    onClick={() => setInputMode('manual')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded transition-all ${inputMode === 'manual' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    Lista Manual
                  </button>
              </div>

              {inputMode === 'keywords' ? (
                  <textarea
                    value={batchKeywords}
                    onChange={(e) => setBatchKeywords(e.target.value)}
                    className="w-full h-32 bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder-slate-600 animate-in fade-in"
                    placeholder="Ex: Floresta mágica, dragão perdido, amizade verdadeira..."
                  />
              ) : (
                  <textarea
                    value={manualThemesInput}
                    onChange={(e) => setManualThemesInput(e.target.value)}
                    className="w-full h-32 bg-slate-800 border border-slate-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none placeholder-slate-600 animate-in fade-in"
                    placeholder={`Cole sua lista aqui...\nTema 1\nTema 2\nTema 3`}
                  />
              )}
          </div>

          <div className="space-y-3">
              <div className="flex items-center gap-2 text-pink-400 font-semibold text-sm uppercase tracking-wider">
              <Settings className="w-4 h-4" /> 2. Parâmetros
              </div>
              <div className="bg-slate-800/50 rounded-lg border border-slate-700 p-4 space-y-4">
                  {inputMode === 'keywords' && (
                    <div className="space-y-1">
                        <label className="text-xs text-slate-400 block">Quantidade de Temas (IA)</label>
                        <input
                            type="number"
                            value={batchThemeCount}
                            onChange={(e) => setBatchThemeCount(parseInt(e.target.value) || 1)}
                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm focus:border-pink-500 outline-none"
                        />
                    </div>
                  )}
                  <div className="space-y-1">
                      <label className="text-xs text-slate-400 block">Meta de Caracteres (POR HISTÓRIA)</label>
                      <input
                          type="number"
                          value={batchCharLimit}
                          onChange={(e) => setBatchCharLimit(parseInt(e.target.value) || 1000)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm focus:border-pink-500 outline-none"
                      />
                      {batchCharLimit > 12000 && (
                          <p className="text-[10px] text-yellow-400 mt-1">
                              * Texto longo detectado. Será gerado em partes.
                          </p>
                      )}
                  </div>
              </div>
          </div>

          <div className="mt-auto space-y-3 pt-4">
              {inputMode === 'keywords' ? (
                  <button onClick={generateBatchThemes} disabled={isProcessing} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold text-white flex justify-center items-center gap-2 disabled:opacity-50 transition-all">
                      {isProcessing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Shuffle className="w-4 h-4" />} 1. Gerar Temas
                  </button>
              ) : (
                  <button onClick={processManualThemes} disabled={isProcessing} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold text-white flex justify-center items-center gap-2 disabled:opacity-50 transition-all">
                      <Upload className="w-4 h-4" /> 1. Carregar Lista
                  </button>
              )}

              <button onClick={generateBatchStories} disabled={isProcessing || generatedThemes.length === 0} className="w-full py-3 bg-pink-600 hover:bg-pink-500 rounded-lg font-bold text-white flex justify-center items-center gap-2 disabled:opacity-50 transition-all">
                  {isProcessing ? <Loader2 className="w-4 h-4 animate-spin"/> : <FileText className="w-4 h-4" />} 2. Escrever Histórias
              </button>
          </div>

        </aside>

        {/* Right Content Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-slate-950">

          {/* Tabs Navigation */}
          <div className="flex border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
            <button onClick={() => setActiveTab('console')} className={getTabClass('console')}>
              <Settings className="w-4 h-4" /> Console
            </button>
            <button onClick={() => setActiveTab('batch_selection')} className={getTabClass('batch_selection')}>
              <CheckCircle className="w-4 h-4" /> Seleção de Temas
            </button>
            <button onClick={() => setActiveTab('batch_results')} className={getTabClass('batch_results')}>
              <Layers className="w-4 h-4" /> Histórias Geradas
            </button>
          </div>

          {/* Content Views */}
          <div className="flex-1 relative overflow-hidden">

            {/* CONSOLE VIEW */}
            {activeTab === 'console' && (
              <div className="absolute inset-0 p-4 overflow-y-auto font-mono text-sm space-y-1 custom-scrollbar">
                {logs.length === 0 && <div className="text-slate-600 italic mt-4 text-center">Aguardando operação...</div>}
                {logs.map((log, i) => (
                  <div key={i} className="flex gap-3 animate-in slide-in-from-left-2 duration-300">
                    <span className="text-slate-600 select-none text-xs mt-1">[{log.time}]</span>
                    <span className={`break-words max-w-[90%] ${log.type === 'error' ? 'text-red-400' : log.type === 'success' ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {log.message}
                    </span>
                    {/* Botão de retry manual para erros específicos */}
                    {log.type === 'error' && log.message.includes("Falha após") && !isProcessing && (
                        <button onClick={() => generateBatchStories()} className="ml-auto text-xs bg-slate-800 hover:bg-slate-700 px-2 rounded border border-slate-600 flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" /> Tentar Novamente
                        </button>
                    )}
                  </div>
                ))}
                <div ref={consoleEndRef} />
              </div>
            )}

            {/* THEME SELECTION VIEW */}
            {activeTab === 'batch_selection' && (
                <div className="absolute inset-0 p-6 overflow-y-auto custom-scrollbar">
                    <h2 className="text-lg font-bold text-slate-200 mb-4">Selecione os temas para gerar histórias:</h2>
                    {generatedThemes.length === 0 ? (
                        <div className="text-slate-500 italic">Nenhum tema gerado ainda. Use o painel esquerdo.</div>
                    ) : (
                        <div className="space-y-2">
                            {generatedThemes.map(theme => (
                                <div
                                    key={theme.id}
                                    onClick={() => toggleThemeSelection(theme.id)}
                                    className={`p-4 rounded-lg border cursor-pointer transition-all flex items-start gap-3 ${theme.selected ? 'bg-indigo-900/30 border-indigo-500/50' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}
                                >
                                    <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center ${theme.selected ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'}`}>
                                        {theme.selected && <CheckCircle className="w-3 h-3 text-white" />}
                                    </div>
                                    <p className="text-slate-300 text-sm leading-relaxed">{theme.text}</p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* RESULTS VIEW */}
            {activeTab === 'batch_results' && (
                <div className="flex flex-col h-full animate-in fade-in duration-300">
                    <div className="flex-1 bg-slate-950 p-6 overflow-y-auto custom-scrollbar">
                        {batchStories.length === 0 ? (
                            <div className="text-slate-500 italic text-center mt-10">As histórias geradas aparecerão aqui.</div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {batchStories.map(story => (
                                    <div key={story.id} className="bg-slate-900 border border-slate-800 rounded-lg p-5 flex flex-col h-96 relative">
                                        <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
                                            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">História {story.id + 1}</span>

                                            <div className="flex items-center gap-2">
                                                {story.status === 'done' && (
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); downloadStory(story); }}
                                                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                                                        title="Baixar esta história"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                    </button>
                                                )}

                                                {story.status === 'loading' && <span className="text-xs text-blue-400 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin"/> {story.progress}</span>}
                                                {story.status === 'done' && <span className="text-xs text-emerald-400 flex items-center gap-1"><CheckCircle className="w-3 h-3"/> {story.content.length}</span>}
                                                {story.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500"/>}
                                                {story.status === 'waiting' && <span className="text-slate-600 text-xs">...</span>}
                                            </div>
                                        </div>
                                        <h3 className="text-sm font-medium text-slate-300 mb-3 line-clamp-2 min-h-[2.5em]">{story.theme}</h3>
                                        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-950/50 p-3 rounded text-sm text-slate-400 font-serif leading-relaxed whitespace-pre-wrap">
                                            {story.content || "..."}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="h-16 border-t border-slate-800 bg-slate-900 flex items-center justify-end px-6">
                        <button
                            onClick={downloadAllStories}
                            disabled={batchStories.filter(s => s.status === 'done').length === 0}
                            className="flex items-center gap-2 px-4 py-2 bg-pink-700 hover:bg-pink-600 text-white rounded-md text-sm disabled:opacity-50"
                        >
                            <Download className="w-4 h-4" /> Baixar Todas (Arquivos Separados)
                        </button>
                    </div>
                </div>
            )}

          </div>
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #0f172a; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
      `}</style>
    </div>
  );
}
