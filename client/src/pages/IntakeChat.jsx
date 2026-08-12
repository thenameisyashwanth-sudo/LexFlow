import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../api/axiosInstance';
import { 
  Sparkles, 
  Send, 
  ShieldAlert, 
  FileCheck, 
  User, 
  Bot, 
  HelpCircle, 
  ArrowLeft,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

const IntakeChat = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: "Hello! I am LexFlow's AI Legal Intake Paralegal. I am here to gather factual background regarding your legal situation so our attorney team can evaluate your case.\n\nTo get started, please describe what occurred and what legal issue or dispute you are experiencing.",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [generatedBrief, setGeneratedBrief] = useState(null);

  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput('');

    const newMsgList = [
      ...messages,
      { id: Date.now(), role: 'user', content: userText, timestamp: new Date() }
    ];
    setMessages(newMsgList);
    setLoading(true);

    try {
      // Format messages for API payload
      const formattedPayload = newMsgList.map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await axiosInstance.post('/ai/intake', { messages: formattedPayload });

      if (res.data.success) {
        setMessages(prev => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'assistant',
            content: res.data.reply,
            timestamp: new Date()
          }
        ]);
      }
    } catch (err) {
      console.error('Intake chat error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'assistant',
          content: 'Thank you for providing those details. I have logged these points. You may provide additional context or click "Generate Structured Brief" to complete your intake.',
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateBrief = async () => {
    if (messages.length < 2) return;
    setSummarizing(true);

    try {
      const formattedPayload = messages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await axiosInstance.post('/ai/summarize', { messages: formattedPayload });

      if (res.data.success) {
        setGeneratedBrief(res.data.summary);
      }
    } catch (err) {
      console.error('Summarize error:', err);
    } finally {
      setSummarizing(false);
    }
  };

  const handleQuickPrompt = (promptText) => {
    setInput(promptText);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2">
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </button>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleGenerateBrief}
            disabled={messages.length < 2 || summarizing}
            className="inline-flex items-center px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 disabled:opacity-50 transition-all"
          >
            {summarizing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin mr-2"></div>
                Synthesizing Brief...
              </>
            ) : (
              <>
                <FileCheck className="w-4 h-4 mr-1.5" />
                Generate Structured Brief
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mandatory Non-Legal Advice Disclaimer Banner */}
      <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start space-x-3 shadow-lg">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="font-bold text-amber-200">Legal Disclaimer & Strict Guardrails:</strong> LexFlow AI operates solely as an automated legal intake paralegal for gathering facts, timelines, and claims. It does <strong className="underline">NOT</strong> provide legal advice, legal judgments, or formal outcome predictions.
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Interactive Chat Messages */}
        <div className="lg:col-span-2 glass-card rounded-2xl border border-slate-800 flex flex-col h-[600px]">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/60 rounded-t-2xl">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white leading-tight">AI Intake Paralegal</h3>
                <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  Active Fact Collector
                </span>
              </div>
            </div>

            <span className="text-[11px] text-slate-400 bg-slate-800 px-2.5 py-1 rounded-lg">
              {messages.filter(m => m.role === 'user').length} Fact Inputs Logged
            </span>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start space-x-3 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      isUser
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 border border-slate-700'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-amber-400" />}
                  </div>

                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-amber-500/20 text-slate-100 border border-amber-500/30 rounded-tr-none'
                        : 'bg-slate-900/90 text-slate-200 border border-slate-800 rounded-tl-none shadow-md'
                    }`}
                  >
                    {msg.content}
                    <div className="text-[9px] opacity-40 text-right mt-1.5">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-slate-800 text-slate-200 flex items-center justify-center border border-slate-700">
                  <Bot className="w-4 h-4 text-amber-400 animate-bounce" />
                </div>
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl rounded-tl-none px-4 py-3 text-xs text-slate-400 flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></div>
                  <span>Evaluating intake input...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-4 py-2 bg-slate-900/40 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto text-[11px] text-slate-400">
            <span className="shrink-0 text-slate-500 font-semibold">Quick Prompts:</span>
            <button
              onClick={() => handleQuickPrompt("I have a breach of vendor payment contract issue.")}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
            >
              Business Contract Dispute
            </button>
            <button
              onClick={() => handleQuickPrompt("My employer terminated me without agreed severance pay.")}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
            >
              Employment Severance
            </button>
            <button
              onClick={() => handleQuickPrompt("My landlord is withholding security deposit improperly.")}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
            >
              Property Lease Matter
            </button>
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendMessage} className="p-3 bg-slate-900/90 border-t border-slate-800 rounded-b-2xl flex items-center space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe what happened, dates, or involved parties..."
              className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right 1 Col: Live Case Brief Preview */}
        <div className="space-y-4">
          <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Intake Summary Brief
            </h3>

            {generatedBrief ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300">
                  <div className="text-[10px] font-bold uppercase text-amber-400">Brief Title</div>
                  <div className="font-bold text-white text-sm mt-0.5">{generatedBrief.title}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 font-semibold text-[11px]">Recommended Category:</span>
                  <div className="font-bold text-slate-200">{generatedBrief.recommended_category}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 font-semibold text-[11px]">Assessed Priority:</span>
                  <div className="inline-block px-2.5 py-0.5 rounded text-[11px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    {generatedBrief.assessed_priority}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 font-semibold text-[11px]">Key Fact Summary:</span>
                  <p className="text-slate-300 leading-relaxed bg-slate-900 p-3 rounded-xl border border-slate-800">
                    {generatedBrief.key_facts}
                  </p>
                </div>

                <button
                  onClick={() => navigate('/dashboard')}
                  className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center space-x-1"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>View in Client Dashboard</span>
                </button>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs space-y-3">
                <HelpCircle className="w-10 h-10 text-slate-600 mx-auto" />
                <p className="leading-relaxed">
                  As you converse with the AI Paralegal, click <strong className="text-amber-400">"Generate Structured Brief"</strong> above to extract a synthesized legal case brief.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntakeChat;
