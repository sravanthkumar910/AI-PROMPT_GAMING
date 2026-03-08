import { AnimatePresence, motion } from "framer-motion";
import { Award, Crown, Moon, Sparkles, Sun, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import "./index.css";

const API_BASE = "http://localhost:8000";

export default function PromptGuild() {
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Game State
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState([]);
  const [tokens, setTokens] = useState(120);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [lastScore, setLastScore] = useState(null);
  const [showReward, setShowReward] = useState(false);
  const [focusHint, setFocusHint] = useState(false);
  const [ownedItems, setOwnedItems] = useState([]);
  const [shopMessage, setShopMessage] = useState("");
  const [showTokenPopup, setShowTokenPopup] = useState(false);
  const [tokenGains, setTokenGains] = useState(0);

  // Game Selector State
  const [domains, setDomains] = useState([]);
  const [subdomains, setSubdomains] = useState([]);
  const [levels, setLevels] = useState([]);
  const [selectedDomain, setSelectedDomain] = useState("");
  const [selectedSubdomain, setSelectedSubdomain] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [ragOutput, setRagOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [reward, setReward] = useState(null);

  // Load domains on mount
  useEffect(() => {
    loadDomains();
  }, []);

  // Load subdomains when domain changes
  useEffect(() => {
    if (selectedDomain) {
      loadSubdomains();
    }
  }, [selectedDomain]);

  // Load levels when subdomain changes
  useEffect(() => {
    if (selectedDomain && selectedSubdomain) {
      loadLevels();
    }
  }, [selectedDomain, selectedSubdomain]);
   //this implementation only Levels up by 1 even if xp is more than 200
  /* Level up logic
  useEffect(() => {
    if (xp >= 100) {
      setXp((xp) => xp - 100);
      setLevel((l) => l + 1);
      setTokens((t) => t + 30);
      setShowReward(true);
      setTimeout(() => setShowReward(false), 2200);
    }
  }, [xp]);*/

  //modified code fixing level up by more than 1 if xp is more than 200 
  //example: if xp is 250 level will be increased by 2 and xp will be set to 50
  useEffect(() => {
    if (xp >= 100) {
      const Levelgained = Math.floor(xp / 100);
      setXp((xp) => xp % 100);
      setLevel((l) => l + Levelgained);
      setTokens((t) => t + Levelgained * 30);
      setShowReward(true);
      setTimeout(() => setShowReward(false), 2200);
    }
  }, [xp]);

  // API Calls
  const loadDomains = async () => {
    try {
      const response = await fetch(`${API_BASE}/domains`);
      const data = await response.json();
      setDomains(data);
      if (data.length > 0) {
        setSelectedDomain(data[0]);
        return data[0];
      }
    } catch (err) {
      console.error("Error loading domains:", err);
    }
  };

  const loadSubdomains = async () => {
    if (!selectedDomain) return;
    try {
      const response = await fetch(`${API_BASE}/subdomains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: selectedDomain }),
      });
      const data = await response.json();
      setSubdomains(data);
      if (data.length > 0) {
        setSelectedSubdomain(data[0]);
        return data[0];
      }
    } catch (err) {
      console.error("Error loading subdomains:", err);
    }
  };

  const loadLevels = async () => {
    if (!selectedDomain || !selectedSubdomain) return;
    try {
      const response = await fetch(`${API_BASE}/levels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: selectedDomain,
          subdomain: selectedSubdomain,
        }),
      });
      const data = await response.json();
      setLevels(data);
      if (data.length > 0) {
        setSelectedLevel(data[0]);
      }
    } catch (err) {
      console.error("Error loading levels:", err);
    }
  };

  const loadQuestion = async () => {
    if (!selectedDomain || !selectedSubdomain || !selectedLevel) {
      alert("Please select domain, subdomain, and level.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/question`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: selectedDomain,
          subdomain: selectedSubdomain,
          level: selectedLevel,
        }),
      });
      const data = await response.json();
      setCurrentQuestion(data);
      setPrompt("");
      setRagOutput("");
      setLastScore(null);
      setReward(null);
    } catch (err) {
      console.error("Error loading question:", err);
      alert("Error loading question. Check backend.");
    } finally {
      setLoading(false);
    }
  };

  // const submitPrompt = async () => {
  //   if (loading) return;
  //   const text = prompt.trim();
  //   if (!text) {
  //     alert("Please write your prompt first.");
  //     return;
  //   }

  //   if (!currentQuestion) {
  //     alert("Please load a question first.");
  //     return;
  //   }
  //   setLoading(true);

  //   try {
  //     const response = await fetch(`${API_BASE}/score`, {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({
  //         domain: selectedDomain,
  //         subdomain: selectedSubdomain,
  //         level: selectedLevel,
  //         user_prompt: text,
  //         ideal_embedding: currentQuestion.ideal_embedding || currentQuestion.embedding,
  //         ideal_answer:
  //           currentQuestion.ideal_answer ||
  //           currentQuestion.ideal_prompt ||
  //           currentQuestion["Ideal Prompt Answer"],
  //       }),
  //     });

  //     const data = await response.json();
  //     const score = Math.round(data.score * 10); // Convert to 0-100 scale

  //     setLastScore(score);
  //     setRagOutput(data.rag_prompt || "");

  //     // Handle reward
  //     if (data.reward) {
  //       setReward(data.reward);
  //       setShowReward(true);
  //       setTimeout(() => setShowReward(false), 2000);
  //     }

  //     // Save to history
  //     const entry = {
  //       //it will ensure the id remains unique even in multiple updates in a loop,concurrent submission
  //       id: crypto.randomUUID(), // Date.now(),
  //       text,
  //       score,
  //       time: new Date().toISOString(),
  //     };
  //     setHistory((h) => [entry, ...h].slice(0, 12));

  //     // Award XP and tokens based on score ranges
  //     let tokensGained = 0;
  //     if (score >= 70) {
  //       // 70-100%: 20 tokens
  //       tokensGained = 20;
  //       setTokens((t) => t + 20);
  //       setXp((x) => x + 30);
  //     } else if (score >= 60) {
  //       // 60-70%: 15 tokens
  //       tokensGained = 15;
  //       setTokens((t) => t + 15);
  //       setXp((x) => x + 20);
  //     } else if (score >= 50) {
  //       // 50-60%: 10 tokens
  //       tokensGained = 10;
  //       setTokens((t) => t + 10);
  //       setXp((x) => x + 10);
  //     } else {
  //       // Below 50%: No tokens
  //       setXp((x) => x + 2);
  //     }

  //     // Show popup for scores >= 50%
  //     if (score >= 50) {
  //       setTokenGains(tokensGained);
  //       setShowTokenPopup(true);
  //       setTimeout(() => setShowTokenPopup(false), 4000);
  //     }

  //     setPrompt("");
  //   } catch (err) {
  //     console.error("Error submitting prompt:", err);
  //     alert("Error scoring prompt. Check backend.");
  //   }finally {
  //   setLoading(false); // NEW: Release the lock only when finished
  // }
  // };

  const submitPrompt = async () => {
  if (loading) return;
  const text = prompt.trim();
  if (!text) {
    alert("Please write your prompt first.");
    return;
  }

  if (!currentQuestion) {
    alert("Please load a question first.");
    return;
  }
  setLoading(true);

  try {
    const response = await fetch(`${API_BASE}/score`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        domain: selectedDomain,
        subdomain: selectedSubdomain,
        level: selectedLevel,
        user_prompt: text,
        ideal_embedding: currentQuestion.ideal_embedding || currentQuestion.embedding,
        ideal_answer: currentQuestion.ideal_answer || currentQuestion.ideal_prompt,
      }),
    });

    const data = await response.json();
    
    // Convert 0-10 scale to 0-100. 
    // If the backend returns 0 (invalid/irrelevant), keep it 0.
    const score = data.score > 0 ? Math.round(data.score * 10) : 0;

    setLastScore(score);
    setRagOutput(data.rag_prompt || "");

    // 1. Handle Invalid/Irrelevant Prompts (Score 0)
    if (score === 0) {
      setShopMessage("⚠️ Irrelevant prompt or gibberish detected. 0 marks.");
      setTimeout(() => setShopMessage(""), 3000);
      // We don't award XP or Tokens for 0 score
    } else {
      // 2. Award XP and tokens logic (Existing)
      let tokensGained = 0;
      if (score >= 70) {
        tokensGained = 20;
        setTokens((t) => t + 20);
        setXp((x) => x + 30);
      } else if (score >= 60) {
        tokensGained = 15;
        setTokens((t) => t + 15);
        setXp((x) => x + 20);
      } else if (score >= 50) {
        tokensGained = 10;
        setTokens((t) => t + 10);
        setXp((x) => x + 10);
      } else {
        setXp((x) => x + 2); // Small pittance for trying
      }

      // 3. Handle reward & popup for successful attempts
      if (data.reward) {
        setReward(data.reward);
        setShowReward(true);
        setTimeout(() => setShowReward(false), 2000);
      }

      if (score >= 50) {
        setTokenGains(tokensGained);
        setShowTokenPopup(true);
        setTimeout(() => setShowTokenPopup(false), 4000);
      }
    }

    // Save to history regardless of score
    const entry = {
      id: crypto.randomUUID(),
      text,
      score,
      time: new Date().toISOString(),
    };
    setHistory((h) => [entry, ...h].slice(0, 12));

    setPrompt("");
  } catch (err) {
    console.error("Error submitting prompt:", err);
    alert("Error scoring prompt. Check backend.");
  } finally {
    setLoading(false);
  }
};

  const quickPrompt = (template) => {
    setPrompt(template);
    setFocusHint(true);
    setTimeout(() => setFocusHint(false), 1000);
  };

  const shopItems = [
    { id: 1, name: "Prompt Skin", cost: 50, description: "Unlock custom UI theme" },
    { id: 2, name: "Boost XP", cost: 100, description: "Get +50 XP instantly" },
  ];

  const buyItem = (item) => {
    if (tokens >= item.cost) {
      setTokens((t) => t - item.cost);
      setOwnedItems((items) => [...items, item.id]);
      setShopMessage(`✓ Purchased ${item.name}!`);
      setTimeout(() => setShopMessage(""), 2000);
      
      if (item.id === 2) {
        // Boost XP item
        setXp((x) => Math.min(100, x + 50));
      }
    } else {
      setShopMessage(`✗ Not enough tokens! Need ${item.cost - tokens} more`);
      setTimeout(() => setShopMessage(""), 2000);
    }
  };

  return (
    <div
      className={`min-h-screen transition-colors duration-300 p-6 ${
        isDarkMode
          ? "bg-gradient-to-b from-[#05060a] to-[#0b0f17] text-slate-100"
          : "bg-gradient-to-b from-blue-50 via-cyan-50 to-sky-100 text-slate-900"
      }`}
    >
      {/* Helper function for theme-aware classes */}
      {/* Top Bar */}
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div
            className={`p-2 rounded-2xl shadow-2xl border ${
              isDarkMode
                ? "bg-gradient-to-br from-[#0b1220] to-[#08101a] border-[#1b2a3a]/40"
                : "bg-gradient-to-br from-white to-sky-50 border-sky-200 shadow-lg"
            }`}
          >
            <div className="w-12 h-12 flex items-center justify-center text-2xl font-extrabold tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-[#7ee787] to-[#6ee7ff]">
              P•G
            </div>
          </div>
          <div>
            <h1 className="text-xl font-semibold leading-tight">Prompt Guild</h1>
            <p
              className={`text-xs ${
                isDarkMode ? "text-slate-400" : "text-sky-600"
              }`}
            >
              Earn rewards for crafting perfect prompts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`flex items-center gap-3 px-3 py-2 rounded-full border shadow-inner ${
              isDarkMode
                ? "bg-[#06101a] border-[#1b2a3a]"
                : "bg-white border-sky-200 shadow-md"
            }`}
          >
            <Zap className="w-5 h-5 text-yellow-300" />
            <div className="text-right">
              <div
                className={`text-xs ${
                  isDarkMode ? "text-slate-400" : "text-sky-600"
                }`}
              >
                Tokens
              </div>
              <div
                className={`text-sm font-medium ${
                  isDarkMode ? "text-slate-100" : "text-sky-900"
                }`}
              >
                {tokens}
              </div>
            </div>
          </div>

          <div
            className={`flex items-center gap-3 px-3 py-2 rounded-full border ${
              isDarkMode
                ? "bg-[#06101a] border-[#1b2a3a]"
                : "bg-white border-sky-200 shadow-md"
            }`}
          >
            <Crown className="w-5 h-5 text-pink-400" />
            <div className="text-right">
              <div
                className={`text-xs ${
                  isDarkMode ? "text-slate-400" : "text-sky-600"
                }`}
              >
                Level
              </div>
              <div
                className={`text-sm font-medium ${
                  isDarkMode ? "text-slate-100" : "text-sky-900"
                }`}
              >
                {level}
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`flex items-center gap-2 px-3 py-2 rounded-full border transition-colors ${
              isDarkMode
                ? "bg-[#06101a] border-[#1b2a3a] hover:border-[#2b6b8a]"
                : "bg-white border-sky-200 hover:border-sky-300 shadow-md hover:shadow-lg"
            }`}
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDarkMode ? (
              <Sun className="w-5 h-5 text-yellow-400" />
            ) : (
              <Moon className="w-5 h-5 text-sky-600" />
            )}
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <main className="grid grid-cols-12 gap-6">
        {/* Left - Core Interaction */}
        <section className="col-span-8">
          <div
            className={`rounded-2xl p-6 shadow-2xl border ${
              isDarkMode
                ? "bg-[linear-gradient(180deg,#07111a,rgba(7,17,26,0.6))] border-[#15314a]"
                : "bg-gradient-to-br from-white via-sky-50 to-cyan-50 border-sky-200 shadow-lg"
            }`}
          >
            {/* Game Selection */}
            <div className="mb-6 grid grid-cols-3 gap-3">
              <div>
                <label
                  className={`block text-xs mb-2 ${
                    isDarkMode ? "text-slate-400" : "text-sky-700 font-medium"
                  }`}
                >
                  Domain
                </label>
                <select
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  className={`w-full rounded-lg p-2 text-sm border transition-colors ${
                    isDarkMode
                      ? "bg-[#03121a] border-[#163244] text-slate-100"
                      : "bg-white border-sky-300 text-sky-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                  }`}
                >
                  {domains.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className={`block text-xs mb-2 ${
                    isDarkMode ? "text-slate-400" : "text-sky-700 font-medium"
                  }`}
                >
                  Subdomain
                </label>
                <select
                  value={selectedSubdomain}
                  onChange={(e) => setSelectedSubdomain(e.target.value)}
                  className={`w-full rounded-lg p-2 text-sm border transition-colors ${
                    isDarkMode
                      ? "bg-[#03121a] border-[#163244] text-slate-100"
                      : "bg-white border-sky-300 text-sky-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                  }`}
                >
                  {subdomains.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className={`block text-xs mb-2 ${
                    isDarkMode ? "text-slate-400" : "text-sky-700 font-medium"
                  }`}
                >
                  Level
                </label>
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className={`w-full rounded-lg p-2 text-sm border transition-colors ${
                    isDarkMode
                      ? "bg-[#03121a] border-[#163244] text-slate-100"
                      : "bg-white border-sky-300 text-sky-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                  }`}
                >
                  {levels.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={loadQuestion}
              disabled={loading}
              className={`w-full mb-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isDarkMode
                  ? "bg-gradient-to-r from-[#6ee7ff]/20 to-[#7ee787]/10 border border-[#2b6b8a] text-slate-100 hover:opacity-80"
                  : "bg-gradient-to-r from-sky-100 to-cyan-100 border border-sky-400 text-sky-900 hover:from-sky-200 hover:to-cyan-200"
              }`}
            >
              {loading ? "Loading..." : "Load Question"}
            </button>

            {currentQuestion && (
              <div
                className={`mb-4 p-4 rounded-lg border ${
                  isDarkMode
                    ? "bg-[#02121a] border-[#113042]"
                    : "bg-sky-50 border-sky-300"
                }`}
              >
                <h3
                  className={`text-sm font-semibold mb-2 ${
                    isDarkMode ? "text-slate-100" : "text-sky-900"
                  }`}
                >
                  Question:
                </h3>
                <p
                  className={`text-sm ${
                    isDarkMode ? "text-slate-300" : "text-sky-800"
                  }`}
                >
                  {currentQuestion.question}
                </p>
                {currentQuestion.hint && (
                  <div
                    className={`mt-2 p-2 rounded border ${
                      isDarkMode
                        ? "bg-[#0a1620] border-[#153244]"
                        : "bg-cyan-100 border-cyan-300"
                    }`}
                  >
                    <p
                      className={`text-xs ${
                        isDarkMode
                          ? "text-slate-400"
                          : "text-cyan-800"
                      }`}
                    >
                      <strong>Hint:</strong> {currentQuestion.hint}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-start gap-4">
              <div className="flex-1">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitPrompt();
                  }}
                  className="space-y-4"
                >
                  <label
                    className={`block text-sm font-medium ${
                      isDarkMode ? "text-slate-400" : "text-sky-700"
                    }`}
                  >
                    Type your prompt
                  </label>
                  <div
                    className={`relative rounded-xl border ${
                      focusHint
                        ? isDarkMode
                          ? "ring-2 ring-[#6ee7ff]/40"
                          : "ring-2 ring-sky-400"
                        : isDarkMode
                        ? "border-[#163244]"
                        : "border-sky-300"
                    } ${
                      isDarkMode ? "bg-[#03121a]" : "bg-white"
                    } p-3`}
                  >
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      rows={5}
                      placeholder={`E.g. "Generate a cyberpunk character backstory focused on motives and flaws..."`}
                      className={`w-full resize-none outline-none text-sm ${
                        isDarkMode
                          ? "bg-transparent text-slate-100 placeholder:text-slate-500"
                          : "bg-white text-sky-900 placeholder:text-sky-400"
                      }`}
                    />

                    <div className="absolute right-3 bottom-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => quickPrompt("Create a detailed concept:")}
                        className={`text-xs px-3 py-1 rounded-lg border transition-colors ${
                          isDarkMode
                            ? "bg-[#0e1722] border-[#1f3546]"
                            : "bg-sky-100 border-sky-300 text-sky-900"
                        }`}
                      >
                        Quick
                      </button>
                      <button
                        onClick={submitPrompt}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                          isDarkMode
                            ? "bg-gradient-to-r from-[#6ee7ff]/20 to-[#7ee787]/10 border border-[#2b6b8a]"
                            : "bg-gradient-to-r from-sky-200 to-cyan-200 border border-sky-400 text-sky-900 hover:from-sky-300 hover:to-cyan-300"
                        }`}
                      >
                        Submit
                      </button>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between text-xs font-medium ${
                      isDarkMode ? "text-slate-400" : "text-sky-700"
                    }`}
                  >
                    <div>Tips: be specific, include desired format & constraints</div>
                    <div>{prompt.length} chars</div>
                  </div>
                </form>

                {/* Score + Gauge */}
                <div className="mt-4 flex items-center gap-4">
                  <div className="flex-1">
                    <div
                      className={`text-xs mb-2 font-medium ${
                        isDarkMode ? "text-slate-400" : "text-sky-700"
                      }`}
                    >
                      Last Prompt Score
                    </div>
                    <div
                      className={`h-4 rounded-full border overflow-hidden ${
                        isDarkMode
                          ? "bg-[#0a1620] border-[#153244]"
                          : "bg-sky-100 border-sky-300"
                      }`}
                    >
                      <div
                        style={{ width: `${lastScore ?? 0}%` }}
                        className={`h-full text-[10px] font-semibold flex items-center justify-end pr-2 transition-all duration-600 ${
                          lastScore >= 95
                            ? "bg-gradient-to-r from-yellow-300 to-pink-400"
                            : "bg-gradient-to-r from-[#4ade80] to-[#06b6d4]"
                        }`}
                      >
                        {lastScore ?? 0}%
                      </div>
                    </div>
                  </div>

                  <div className="w-48 text-right">
                    <div
                      className={`text-xs font-medium ${
                        isDarkMode ? "text-slate-400" : "text-sky-700"
                      }`}
                    >
                      XP
                    </div>
                    <div
                      className={`text-sm font-medium ${
                        isDarkMode ? "" : "text-sky-900"
                      }`}
                    >
                      {xp}/100
                    </div>
                  </div>
                </div>

                {/* RAG Output */}
                {ragOutput && (
                  <div
                    className={`mt-4 p-3 rounded-xl border ${
                      isDarkMode
                        ? "bg-[#02121a] border-[#113042]"
                        : "bg-sky-50 border-sky-200"
                    }`}
                  >
                    <div
                      className={`text-xs mb-2 font-medium ${
                        isDarkMode ? "text-slate-400" : "text-sky-700"
                      }`}
                    >
                      Ideal Prompt:
                    </div>
                    <div
                      className={`text-sm ${
                        isDarkMode ? "text-slate-200" : "text-sky-900"
                      }`}
                    >
                      {ragOutput}
                    </div>
                  </div>
                )}

                {/* Reward animation */}
                <AnimatePresence>
                  {showReward && reward && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={`mt-4 p-3 rounded-xl border flex items-center gap-3 ${
                        isDarkMode
                          ? "bg-gradient-to-r from-[#072034]/40 to-[#0a1e2a]/40 border-[#1d3d50]"
                          : "bg-gradient-to-r from-sky-100/60 to-cyan-100/60 border-sky-300"
                      }`}
                    >
                      <Sparkles
                        className={`w-6 h-6 ${
                          isDarkMode ? "text-yellow-300" : "text-yellow-600"
                        }`}
                      />
                      <div>
                        <div
                          className={`text-sm font-semibold ${
                            isDarkMode ? "" : "text-sky-900"
                          }`}
                        >
                          {reward.name}
                        </div>
                        <div
                          className={`text-xs ${
                            isDarkMode ? "text-slate-400" : "text-sky-700"
                          }`}
                        >
                          {reward.message}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* History */}
            <div className="mt-6">
              <div
                className={`text-xs mb-3 font-medium ${
                  isDarkMode ? "text-slate-400" : "text-sky-700"
                }`}
              >
                Recent Prompts
              </div>
              <div className="grid grid-cols-3 gap-3">
                {history.length === 0 && (
                  <div
                    className={`text-sm col-span-3 ${
                      isDarkMode ? "text-slate-500" : "text-sky-600"
                    }`}
                  >
                    No prompts yet — try making one!
                  </div>
                )}
                {history.map((h) => (
                  <div
                    key={h.id}
                    className={`col-span-1 p-3 rounded-xl border ${
                      isDarkMode
                        ? "bg-[#02121a] border-[#113042]"
                        : "bg-white border-sky-200"
                    }`}
                  >
                    <div
                      className={`text-xs mb-2 truncate font-medium ${
                        isDarkMode ? "text-slate-400" : "text-sky-600"
                      }`}
                    >
                      {new Date(h.time).toLocaleTimeString()}
                    </div>
                    <div
                      className={`text-sm font-medium mb-2 truncate ${
                        isDarkMode ? "" : "text-sky-900"
                      }`}
                    >
                      {h.text}
                    </div>
                    <div
                      className={`text-xs ${
                        isDarkMode ? "text-slate-300" : "text-sky-700"
                      }`}
                    >
                      Score: {h.score}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Right - Profile / Shop / Settings */}
        <aside className="col-span-4">
          <div
            className={`rounded-2xl p-6 shadow-2xl space-y-6 border ${
              isDarkMode
                ? "bg-[linear-gradient(180deg,#04111a,#071226)] border-[#153244]"
                : "bg-gradient-to-br from-white via-sky-50 to-cyan-50 border-sky-200"
            }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold ${
                  isDarkMode
                    ? "bg-gradient-to-br from-[#0b1b27] to-[#03202b]"
                    : "bg-gradient-to-br from-sky-100 to-cyan-100 text-sky-700"
                }`}
              >
                N
              </div>
              <div>
                <div
                  className={`text-sm font-semibold ${
                    isDarkMode ? "text-slate-100" : "text-sky-900"
                  }`}
                >
                  Nexa
                </div>
                <div
                  className={`text-xs ${
                    isDarkMode ? "text-slate-400" : "text-sky-600"
                  }`}
                >
                  Master Prompter
                </div>
              </div>
            </div>

            <div>
              <div
                className={`text-xs mb-2 ${
                  isDarkMode ? "text-slate-400" : "text-sky-700 font-medium"
                }`}
              >
                Progress to next level
              </div>
              <div
                className={`h-3 rounded-full border overflow-hidden ${
                  isDarkMode
                    ? "bg-[#07131a] border-[#143044]"
                    : "bg-sky-100 border-sky-300"
                }`}
              >
                <div
                  style={{ width: `${xp}%` }}
                  className={`h-full transition-all ${
                    isDarkMode
                      ? "bg-gradient-to-r from-[#6ee7ff] to-[#7ee787]"
                      : "bg-gradient-to-r from-sky-400 to-cyan-400"
                  }`}
                />
              </div>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 ${
                isDarkMode ? "pt-2" : "pt-4 border-t border-sky-200"
              }`}
            >
              <div
                className={`p-3 rounded-lg border text-center ${
                  isDarkMode
                    ? "bg-[#04121a]/50 border-[#123041]"
                    : "bg-sky-100 border-sky-300"
                }`}
              >
                <div
                  className={`text-xs font-medium ${
                    isDarkMode ? "text-slate-400" : "text-sky-700"
                  }`}
                >
                  Wins
                </div>
                <div
                  className={`text-lg font-semibold ${
                    isDarkMode ? "" : "text-sky-900"
                  }`}
                >
                  {history.length}
                </div>
              </div>
              <div
                className={`p-3 rounded-lg border text-center ${
                  isDarkMode
                    ? "bg-[#04121a]/50 border-[#123041]"
                    : "bg-sky-100 border-sky-300"
                }`}
              >
                <div
                  className={`text-xs font-medium ${
                    isDarkMode ? "text-slate-400" : "text-sky-700"
                  }`}
                >
                  Streak
                </div>
                <div
                  className={`text-lg font-semibold ${
                    isDarkMode ? "" : "text-sky-900"
                  }`}
                >
                  {history.filter((h) => h.score >= 50).length}
                </div>
              </div>
            </div>

            <div className={isDarkMode ? "pt-2" : "pt-4 border-t border-sky-200"}>
              <div
                className={`text-xs mb-2 font-medium ${
                  isDarkMode ? "text-slate-400" : "text-sky-700"
                }`}
              >
                Shop
              </div>
              <div className="flex flex-col gap-2">
                {shopItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => buyItem(item)}
                    className={`w-full py-2 rounded-lg border text-sm transition-opacity hover:opacity-80 ${
                      isDarkMode
                        ? "bg-[#072033] border-[#164459]"
                        : "bg-sky-100 border-sky-300 text-sky-900 font-medium"
                    }`}
                    title={item.description}
                  >
                    {item.name} ({item.cost})
                  </button>
                ))}
              </div>
              {shopMessage && (
                <div
                  className={`mt-2 text-xs text-center font-medium ${
                    isDarkMode ? "text-amber-300" : "text-amber-600"
                  }`}
                >
                  {shopMessage}
                </div>
              )}
              {ownedItems.length > 0 && (
                <div
                  className={`mt-3 p-2 rounded-lg border ${
                    isDarkMode
                      ? "bg-[#04121a]/50 border-[#123041]"
                      : "bg-sky-50 border-sky-200"
                  }`}
                >
                  <div
                    className={`text-xs mb-1 font-medium ${
                      isDarkMode ? "text-slate-400" : "text-sky-700"
                    }`}
                  >
                    Owned Items
                  </div>
                  <div
                    className={`text-xs ${
                      isDarkMode ? "text-slate-200" : "text-sky-900"
                    }`}
                  >
                    {ownedItems.map((itemId) => {
                      const item = shopItems.find((i) => i.id === itemId);
                      return item ? item.name : null;
                    }).filter(Boolean).join(", ")}
                  </div>
                </div>
              )}
            </div>

            <div
              className={`pt-4 border-t ${
                isDarkMode ? "border-[#143044]" : "border-sky-200"
              }`}
            >
              <div
                className={`text-xs font-medium mb-3 ${
                  isDarkMode ? "text-slate-400" : "text-sky-700"
                }`}
              >
                Settings
              </div>
              <div
                className={`flex items-center justify-between text-sm ${
                  isDarkMode ? "" : "text-sky-900"
                }`}
              >
                <div>Auto-evaluate</div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="ml-2 accent-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Aesthetic footer card */}
          <div
            className={`mt-6 rounded-xl p-4 border flex items-center gap-3 ${
              isDarkMode
                ? "bg-[#02111a]/40 border-[#122a39]"
                : "bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200"
            }`}
          >
            <Award
              className={`w-6 h-6 ${isDarkMode ? "text-yellow-400" : "text-yellow-600"}`}
            />
            <div>
              <div
                className={`text-sm font-semibold ${
                  isDarkMode ? "" : "text-sky-900"
                }`}
              >
                Season Pass
              </div>
              <div
                className={`text-xs ${
                  isDarkMode ? "text-slate-400" : "text-sky-600"
                }`}
              >
                Complete prompts to unlock exclusive skins
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Floating Reward Badge */}
      <div aria-hidden className="pointer-events-none">
        <AnimatePresence>
          {showReward && reward && (
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed right-8 top-24"
            >
              <div className="rounded-2xl p-3 bg-gradient-to-r from-[#0b1720]/80 to-[#06202b]/80 border border-[#1b394f] shadow-lg flex items-center gap-3">
                <Sparkles className="w-6 h-6 text-yellow-300" />
                <div>
                  <div className="text-sm font-semibold">{reward.name}</div>
                  <div className="text-xs text-slate-400">{reward.message}</div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Neon Popup Modal for Token Rewards */}
      <AnimatePresence>
        {showTokenPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => setShowTokenPopup(false)}
            />

            {/* Popup Card */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.8, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 20 }}
              className="relative z-50"
            >
              <div
                className={`relative rounded-2xl p-8 shadow-2xl overflow-hidden ${
                  isDarkMode
                    ? "bg-[#03111a] border border-[#1a4d6d]"
                    : "bg-white border border-slate-200"
                } neon-border-popup`}
              >
                {/* Neon glow background */}
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-transparent to-pink-500/10 pointer-events-none" />

                {/* Content */}
                <div className="relative z-10 text-center max-w-sm">
                  {/* Celebration Icon */}
                  <motion.div
                    animate={{
                      scale: [1, 1.2, 1],
                      rotate: [0, 10, -10, 0],
                    }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="mb-4 flex justify-center"
                  >
                    <Sparkles className="w-12 h-12 text-cyan-400" />
                  </motion.div>

                  {/* Title */}
                  <h2
                    className={`text-2xl font-bold mb-2 ${
                      isDarkMode ? "text-slate-100" : "text-slate-900"
                    }`}
                  >
                    🎉 Excellent Prompt!
                  </h2>

                  {/* Message */}
                  <p
                    className={`text-sm mb-6 ${
                      isDarkMode ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    Your prompt was great! You've earned a reward.
                  </p>

                  {/* Token Display */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className={`inline-block rounded-lg p-4 mb-6 ${
                      isDarkMode
                        ? "bg-gradient-to-r from-[#0d2d3d] to-[#0a1f2e] border border-[#2a6d8a]"
                        : "bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-200"
                    } neon-glow-text`}
                  >
                    <div
                      className={`text-4xl font-bold mb-1 ${
                        isDarkMode ? "text-cyan-400" : "text-cyan-600"
                      }`}
                    >
                      +{tokenGains} 💰
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        isDarkMode ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      TOKENS EARNED
                    </div>
                  </motion.div>

                  {/* Motivational Text */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    className={`text-sm font-medium mb-6 ${
                      isDarkMode
                        ? "text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-400"
                        : "text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 to-pink-600"
                    }`}
                  >
                    Keep crafting amazing prompts! 🚀
                  </motion.div>

                  {/* Close Button */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowTokenPopup(false)}
                    className={`w-full py-2 rounded-lg font-medium transition-all ${
                      isDarkMode
                        ? "bg-gradient-to-r from-cyan-600/20 to-pink-600/20 border border-cyan-500/50 text-cyan-300 hover:border-cyan-400 hover:from-cyan-600/30 hover:to-pink-600/30"
                        : "bg-gradient-to-r from-cyan-100 to-pink-100 border border-cyan-300 text-cyan-700 hover:from-cyan-200 hover:to-pink-200"
                    }`}
                  >
                    Continue
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer
        className={`mt-8 text-xs text-center ${
          isDarkMode ? "text-slate-500" : "text-slate-600"
        }`}
      >
        Prompt Guild - Gamified prompt engineering learning experience
      </footer>
    </div>
  );
}
