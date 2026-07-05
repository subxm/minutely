import React, { useState, useRef } from 'react';
import { Upload, FileText, Sparkles, X, AlertCircle } from 'lucide-react';

export default function UploadSection({ onAnalyze, isLoading, user, onRequireLogin }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      onRequireLogin();
      return;
    }
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    setError(null);
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    if (!['txt', 'docx', 'pdf'].includes(ext)) {
      setError("Unsupported file format. Please upload a TXT, DOCX, or PDF file.");
      setFile(null);
      return;
    }
    
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("File size exceeds 10MB limit.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setText('');
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      onRequireLogin();
      return;
    }

    if (file) {
      onAnalyze({ file });
    } else if (text.trim().length >= 50) {
      onAnalyze({ text });
    } else {
      setError("Please paste a transcript of at least 50 characters or upload a supported file.");
    }
  };

  const isSubmitDisabled = user ? (!file && text.trim().length < 50) : false;

  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const loadingMessages = [
    "Reading transcript content...",
    "Normalizing transcript headers...",
    "Extracting discussion owners...",
    "Running structural synthesis...",
    "Validating extracted metadata..."
  ];

  React.useEffect(() => {
    let interval;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
    } else {
      setLoadingMsgIdx(0);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 px-4 text-center animate-fade-in">
        <div className="relative flex h-10 w-10 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-border border-t-brand-accent"></div>
        </div>
        <h3 className="mt-4 font-serif text-base text-brand-text">Analyzing meeting transcript</h3>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-brand-textTertiary">
          {loadingMessages[loadingMsgIdx]}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-in">
      
      {/* Left Aligned Page Header */}
      <div className="text-left mb-8">
        <h1 className="text-2xl font-medium tracking-tight text-brand-text">
          New Analysis
        </h1>
        <p className="mt-1 text-xs text-brand-textMuted">
          Upload any Zoom/Google Meet export or paste transcript text to extract structured key decisions and action items.
        </p>
      </div>

      <div className="card-premium p-8 bg-white">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* File Drag and Drop */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-textTertiary mb-2">
              Transcript File
            </label>
            
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={(e) => {
                if (!user) {
                  e.stopPropagation();
                  onRequireLogin();
                  return;
                }
                fileInputRef.current?.click();
              }}
              className={`relative flex flex-col items-center justify-center rounded-2xl border border-dashed p-8 text-center cursor-pointer transition-all ${
                dragActive 
                  ? 'border-brand-text bg-brand-hover/40 shadow-sm' 
                  : 'border-brand-border hover:border-brand-textMuted hover:bg-brand-hover/20 hover:shadow-sm'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".txt,.docx,.pdf"
                onChange={handleFileChange}
                disabled={!user}
              />
              
              {file ? (
                <div className="flex flex-col items-center">
                  <FileText className="text-brand-text mb-2" size={20} />
                  <p className="text-xs font-mono font-medium text-brand-text max-w-xs truncate">{file.name}</p>
                  <p className="text-[9px] font-mono text-brand-textTertiary mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearFile();
                    }}
                    className="mt-3 flex items-center space-x-1 rounded border border-brand-border bg-brand-hover px-2.5 py-1 text-[10px] text-brand-text hover:bg-brand-border transition-colors font-mono uppercase tracking-wider"
                  >
                    <X size={10} />
                    <span>Remove</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center py-2">
                  <Upload className="text-brand-textTertiary mb-2" size={16} />
                  <p className="text-xs text-brand-textMuted">
                    Drag and drop file here, or <span className="text-brand-text font-semibold hover:underline">browse</span>
                  </p>
                  <p className="text-[9px] font-mono text-brand-textTertiary mt-1">
                    TXT, DOCX, or PDF (max 10MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Divider */}
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-brand-divider"></div>
            <span className="flex-shrink mx-3 font-mono text-[9px] font-semibold text-brand-textTertiary uppercase tracking-wider">
              Or paste text
            </span>
            <div className="flex-grow border-t border-brand-divider"></div>
          </div>

          {/* Paste Area */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-textTertiary mb-2">
              Transcript Text
            </label>
            <textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (file) clearFile();
              }}
              onClick={() => {
                if (!user) {
                  onRequireLogin();
                }
              }}
              readOnly={!user}
              placeholder="Paste raw conversation transcript here..."
              rows={8}
              className="w-full rounded-lg border border-brand-border bg-[#F5F3EF] px-3.5 py-2.5 text-xs sm:text-sm text-brand-text placeholder-brand-textTertiary focus:border-brand-text focus:ring-1 focus:ring-brand-text outline-none transition-colors resize-y leading-relaxed cursor-pointer sm:cursor-text"
            />
            <div className="mt-1 flex justify-between font-mono text-[9px] text-brand-textTertiary">
              <span>Minimum 50 characters</span>
              <span>{text.trim().length} characters</span>
            </div>
          </div>

          {/* Error display */}
          {error && (
            <div className="flex items-center space-x-2 rounded-lg border border-brand-text/10 bg-brand-hover/40 p-3 text-xs text-brand-text">
              <AlertCircle size={14} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* CTA Button */}
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className={`w-full flex items-center justify-center space-x-1.5 rounded-lg py-3 text-xs font-semibold uppercase tracking-wider transition-all ${
              isSubmitDisabled
                ? 'bg-brand-hover text-brand-textTertiary cursor-not-allowed border border-brand-border/40'
                : 'bg-brand-accent text-white hover:bg-brand-accentHover active:scale-[0.99]'
            }`}
          >
            <Sparkles size={11} />
            <span>Analyze Transcript</span>
          </button>

        </form>
      </div>
    </div>
  );
}
