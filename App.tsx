
import React, { useState, useCallback, useRef } from 'react';
import { StructuredLecture } from './types';
import { processLectureContent, ProcessingInput } from './services/geminiService';
import { BilingualText } from './components/BilingualText';
import { ThreeDConcept } from './components/ThreeDConcept';
import { LectureSectionView } from './components/LectureSectionView';
import { GoogleGenAI, Modality } from "@google/genai";
import { 
  Upload, 
  FileText, 
  Loader2, 
  Sparkles, 
  LayoutDashboard, 
  Info,
  ChevronRight,
  Menu,
  X,
  Volume2,
  Trash2,
  CheckCircle2,
  FileUp,
  Image as ImageIcon,
  File
} from 'lucide-react';

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioDataToBuffer(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const App: React.FC = () => {
  const [rawInput, setRawInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<{ name: string; type: string; data: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lecture, setLecture] = useState<StructuredLecture | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProcess = useCallback(async () => {
    if (!rawInput.trim() && !selectedFile) return;
    setIsProcessing(true);
    try {
      const input: ProcessingInput = selectedFile 
        ? { file: { data: selectedFile.data.split(',')[1], mimeType: selectedFile.type } }
        : { text: rawInput };

      const result = await processLectureContent(input);
      setLecture(result);
      if (result.sections.length > 0) {
        setActiveSectionId(result.sections[0].id);
      }
    } catch (error) {
      console.error(error);
      alert("Failed to process content. Ensure the file is readable and not password protected.");
    } finally {
      setIsProcessing(false);
    }
  }, [rawInput, selectedFile]);

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setSelectedFile({
        name: file.name,
        type: file.type,
        data: e.target?.result as string
      });
      setRawInput(''); // Clear text if file is chosen
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => setIsDragging(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleSpeakOverview = async () => {
    if (!lecture || isSpeaking) return;
    setIsSpeaking(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Please read this overview clearly: ${lecture.overview.en}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioDataToBuffer(decodeBase64(base64Audio), ctx, 24000, 1);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.onended = () => setIsSpeaking(false);
        source.start();
        return;
      }
    } catch (error) { console.error("TTS Error:", error); }
    setIsSpeaking(false);
  };

  const activeSection = lecture?.sections.find(s => s.id === activeSectionId);

  if (!lecture) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-6 selection:bg-indigo-500 selection:text-white overflow-x-hidden">
        <div className="max-w-4xl w-full space-y-10 bg-white/5 backdrop-blur-xl p-8 md:p-16 rounded-[3rem] shadow-2xl border border-white/10 relative">
          
          <div className="text-center space-y-6">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-tr from-indigo-600 to-violet-600 text-white rounded-[2rem] shadow-2xl shadow-indigo-500/20 mb-4 animate-bounce">
              <Sparkles size={48} />
            </div>
            <h1 className="text-5xl md:text-7xl font-black text-white tracking-tighter">
              Lecture<span className="text-indigo-500">Lens</span>
            </h1>
            <p className="text-slate-400 text-xl max-w-xl mx-auto font-medium">
              Revolutionize your study material with AI-powered bilingual structuring and 3D visualization.
            </p>
          </div>

          <div className="space-y-6">
            {!selectedFile ? (
              <div 
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`relative group transition-all duration-500 ${isDragging ? 'scale-[1.02]' : ''}`}
              >
                <textarea
                  className={`w-full h-80 p-8 rounded-[2rem] border-2 bg-white/5 focus:bg-white/10 focus:border-indigo-500/50 focus:ring-8 focus:ring-indigo-500/10 transition-all outline-none text-indigo-100 placeholder:text-slate-600 resize-none font-medium text-lg ${
                    isDragging ? 'border-indigo-500 bg-white/10' : 'border-white/5'
                  }`}
                  placeholder="Paste your raw lecture notes here, or drop a file below..."
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                />
                
                <div className="mt-4 p-8 border-2 border-dashed border-white/10 rounded-[2rem] flex flex-col items-center justify-center gap-4 hover:border-indigo-500/40 hover:bg-white/5 transition-all cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}>
                  <input type="file" ref={fileInputRef} onChange={onFileSelect} className="hidden" accept=".txt,.pdf,.png,.jpg,.jpeg" />
                  <FileUp size={48} className="text-indigo-500/60" />
                  <div className="text-center">
                    <p className="text-white font-bold">Click or drag a file here</p>
                    <p className="text-slate-500 text-xs mt-1 uppercase tracking-widest font-black">PDF, TXT, or IMAGES supported</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full p-12 rounded-[2rem] border-2 border-indigo-500/50 bg-indigo-500/5 flex flex-col items-center justify-center gap-6 animate-in zoom-in-95 duration-300">
                <div className="p-6 bg-indigo-600 text-white rounded-[2rem] shadow-xl">
                  {selectedFile.type.includes('image') ? <ImageIcon size={48} /> : <File size={48} />}
                </div>
                <div className="text-center">
                  <h3 className="text-2xl font-black text-white">{selectedFile.name}</h3>
                  <p className="text-indigo-300 text-sm mt-1 uppercase tracking-widest font-bold">Ready for Synthesis</p>
                </div>
                <button 
                  onClick={() => setSelectedFile(null)}
                  className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-black uppercase tracking-widest transition-all"
                >
                  Change File
                </button>
              </div>
            )}

            <div className="flex flex-col md:flex-row gap-4">
               <button
                onClick={handleProcess}
                disabled={isProcessing || (!rawInput.trim() && !selectedFile)}
                className="flex-1 py-6 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-[2rem] font-black text-2xl flex items-center justify-center gap-4 transition-all transform active:scale-[0.98] shadow-2xl shadow-indigo-500/40"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="animate-spin" size={32} />
                    Processing Source...
                  </>
                ) : (
                  <>
                    <Upload size={28} />
                    Synthesize Lecture
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-8">
            {[
              { label: '3D Shapes', icon: LayoutDashboard, color: 'text-blue-400' },
              { label: 'Arabic Subtitles', icon: Sparkles, color: 'text-amber-400' },
              { label: 'Exam Focus', icon: Info, color: 'text-emerald-400' },
              { label: 'Phrase Mapping', icon: FileText, color: 'text-violet-400' }
            ].map((feature, i) => (
              <div key={i} className="flex flex-col items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5 transition-colors hover:bg-white/10">
                <feature.icon size={24} className={feature.color} />
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{feature.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      <aside className={`fixed inset-y-0 left-0 z-50 w-80 bg-white border-r border-slate-200 transform transition-transform duration-500 ease-in-out md:translate-x-0 ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="p-8 flex flex-col h-full">
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <Sparkles size={20} />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tighter">LectureLens</h2>
            </div>
            <button className="md:hidden p-2 text-slate-400 hover:text-slate-900" onClick={() => setIsSidebarOpen(false)}><X /></button>
          </div>
          
          <nav className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 ml-2">Navigation Map</div>
            {lecture.sections.map((section) => (
              <button
                key={section.id}
                onClick={() => {
                  setActiveSectionId(section.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-start gap-4 p-5 rounded-3xl transition-all duration-300 group ${
                  activeSectionId === section.id 
                  ? 'bg-indigo-600 text-white font-bold shadow-xl shadow-indigo-200 scale-[1.02]' 
                  : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <div className={`mt-1 p-1 rounded-md transition-colors ${activeSectionId === section.id ? 'bg-white/20' : 'bg-slate-100 group-hover:bg-slate-200'}`}>
                  <ChevronRight size={14} className={`${activeSectionId === section.id ? 'rotate-90' : ''} transition-transform`} />
                </div>
                <div className="text-left flex-1 min-w-0">
                  <div className="truncate font-bold text-sm tracking-tight">{section.title.en}</div>
                  <div className={`text-[10px] mt-1 arabic-subtext font-medium ${activeSectionId === section.id ? 'text-indigo-100' : 'text-slate-400'}`} dir="rtl">
                    {section.title.ar}
                  </div>
                </div>
              </button>
            ))}
          </nav>

          <div className="mt-8 pt-8 border-t border-slate-100">
            <button 
              onClick={() => {
                if(confirm("Discard current lecture and start over?")) {
                  setLecture(null);
                  setSelectedFile(null);
                  setRawInput('');
                }
              }}
              className="w-full p-5 text-slate-500 hover:text-red-500 hover:bg-red-50 text-sm font-bold flex items-center justify-center gap-3 rounded-3xl transition-all"
            >
              <Upload size={18} /> Discard & Reset
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 md:ml-80 min-h-screen">
        <header className="sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-100 px-8 py-6 flex items-center justify-between md:hidden">
           <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
                <Sparkles size={16} />
              </div>
              <h2 className="text-xl font-black text-slate-900">LectureLens</h2>
            </div>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 bg-slate-100 rounded-xl text-slate-600"><Menu /></button>
        </header>

        <div className="max-w-6xl mx-auto px-6 md:px-12 py-12 md:py-24 space-y-24">
          <div className="space-y-10 animate-in fade-in slide-in-from-top-4 duration-1000">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-indigo-100 text-indigo-700 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                <Sparkles size={12} /> AI Synthesized Course
              </div>
              <BilingualText 
                data={lecture.mainTitle} 
                as="h1" 
                className="text-5xl md:text-8xl font-black text-slate-900 leading-[1.1] tracking-tighter" 
                subClassName="text-2xl mt-2"
              />
            </div>

            <div className="relative group p-10 bg-white rounded-[3rem] border border-slate-200 shadow-sm transition-all hover:shadow-xl hover:border-indigo-100 overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600" />
               <div className="flex items-center justify-between mb-6">
                 <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                   <Info size={14} className="text-indigo-500" /> Executive Overview
                 </h3>
                 <button 
                  onClick={handleSpeakOverview}
                  disabled={isSpeaking}
                  className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl hover:bg-indigo-100 transition-colors disabled:opacity-50"
                 >
                   {isSpeaking ? <Loader2 size={20} className="animate-spin" /> : <Volume2 size={20} />}
                 </button>
               </div>
               <BilingualText 
                data={lecture.overview} 
                as="p" 
                className="text-slate-700 text-xl md:text-2xl leading-relaxed font-medium" 
                subClassName="text-lg mt-6"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            <div className="lg:col-span-8 space-y-20">
              {activeSection && <LectureSectionView section={activeSection} />}
            </div>
            
            <div className="lg:col-span-4">
              <div className="space-y-8 sticky top-24">
                <div className="p-8 bg-slate-900 rounded-[3rem] shadow-2xl border border-white/10 space-y-6 overflow-hidden relative">
                  <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl" />
                  <div className="flex items-center justify-between relative">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                      <LayoutDashboard className="text-indigo-400" size={16} />
                      Spatial Anchor
                    </h3>
                  </div>
                  <ThreeDConcept color={activeSectionId ? `#${Math.floor(Math.random()*16777215).toString(16)}` : '#6366f1'} />
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                    <p className="text-xs text-slate-400 leading-relaxed italic">
                      This 3D model serves as a mnemonic anchor. Interact with it while studying the current section to improve memory retention.
                    </p>
                  </div>
                </div>

                <div className="p-8 bg-indigo-600 rounded-[3rem] shadow-xl text-white space-y-4">
                  <h4 className="text-lg font-bold flex items-center gap-2">
                    <CheckCircle2 size={20} /> Learning Tip
                  </h4>
                  <p className="text-indigo-100 text-sm leading-relaxed">
                    Hover over English phrases to focus on their structure. The Arabic translation below is aligned to maintain conceptual parity.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="max-w-6xl mx-auto px-8 py-20 border-t border-slate-200 text-center space-y-4">
          <div className="flex justify-center gap-4 text-slate-300">
            <Sparkles size={24} />
          </div>
          <p className="text-slate-400 text-sm font-bold tracking-widest uppercase">
            LectureLens Studio &bull; Precision Learning Environment
          </p>
          <div className="text-[10px] text-slate-300 font-mono">
            BUILD_VERSION: 2.6.0-FILEUP &bull; API_STATUS: CONNECTED
          </div>
        </footer>
      </main>
    </div>
  );
};

export default App;
