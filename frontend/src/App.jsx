import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import UploadSection from './components/UploadSection';
import Dashboard from './components/Dashboard';
import History from './components/History';
import About from './components/About';
import { ShieldAlert, Sparkles, X } from 'lucide-react';

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
  ? 'http://localhost:8000' 
  : '';

export default function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [user, setUser] = useState(null);
  const [result, setResult] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [googleClientId, setGoogleClientId] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Fetch API configurations on mount
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/config`);
        if (res.ok) {
          const data = await res.json();
          setGoogleClientId(data.google_client_id);
        }
      } catch (e) {
        console.error("Failed to fetch public config:", e);
      }
    };
    fetchConfig();
  }, []);

  // Load user session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('minutely_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Failed to parse saved user session", e);
      }
    }
  }, []);

  // Fetch user meetings when user changes
  useEffect(() => {
    if (user) {
      fetchMeetings();
    }
  }, [user]);

  const fetchMeetings = async () => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/api/meetings?user_id=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setMeetings(data);
      }
    } catch (e) {
      console.error("Error fetching meetings list:", e);
    }
  };

  const handleAnalyze = async ({ text, file }) => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);

    const formData = new FormData();
    formData.append('user_id', user.id);
    if (file) {
      formData.append('file', file);
    } else {
      formData.append('text', text);
    }

    try {
      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Failed to analyze transcript.");
      }

      const analyzedMeeting = await response.json();
      setResult(analyzedMeeting);
      setActiveTab('dashboard');
      
      setMeetings(prev => [analyzedMeeting, ...prev]);
    } catch (err) {
      console.error("Analysis failed:", err);
      setErrorMsg(err.message || "An unexpected error occurred during AI analysis.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!result || !user) return;
    const pdfUrl = `${API_BASE}/api/meetings/${result.id}/pdf?user_id=${user.id}`;
    
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `Minutely_${result.title.replace(/\s+/g, '_')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteMeeting = async (id) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_BASE}/api/meetings/${id}?user_id=${user.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setMeetings(prev => prev.filter(m => m.id !== id));
        if (result && result.id === id) {
          setResult(null);
          setActiveTab('upload');
        }
      } else {
        const err = await res.json();
        console.error("Failed to delete:", err.detail);
      }
    } catch (e) {
      console.error("Error deleting meeting:", e);
    }
  };

  const handleViewMeeting = (meeting) => {
    if (!meeting.markdown) {
      meeting.markdown = `# 🟡 ${meeting.title}\n\n${meeting.summary}`;
    }
    setResult(meeting);
    setActiveTab('dashboard');
  };

  const handleGoogleCredentialResponse = async (response) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: response.credential })
      });
      
      if (!res.ok) {
        throw new Error("Failed to verify Google session.");
      }
      
      const profile = await res.json();
      setUser(profile);
      localStorage.setItem('minutely_user', JSON.stringify(profile));
      setShowLoginModal(false);
    } catch (e) {
      console.error("Google login failure:", e);
      setErrorMsg("Failed to authenticate Google credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Dynamically initialize Google sign-in button when modal opens
  useEffect(() => {
    if (showLoginModal && googleClientId) {
      const initGoogleBtn = () => {
        if (window.google) {
          try {
            window.google.accounts.id.initialize({
              client_id: googleClientId,
              callback: handleGoogleCredentialResponse
            });
            window.google.accounts.id.renderButton(
              document.getElementById("google-signin-button"),
              { theme: "outline", size: "large", width: 280 }
            );
          } catch (err) {
            console.error("Error rendering Google button:", err);
          }
        } else {
          setTimeout(initGoogleBtn, 200);
        }
      };
      initGoogleBtn();
    }
  }, [showLoginModal, googleClientId]);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('minutely_user');
    setResult(null);
    setActiveTab('upload');
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col justify-between">
      
      <div>
        <Navbar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          user={user}
          onLogin={() => setShowLoginModal(true)}
          onLogout={handleLogout}
        />

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="container mx-auto max-w-4xl mt-6 px-4">
            <div className="flex items-center justify-between rounded-lg border border-brand-border bg-brand-hover p-4 text-xs text-brand-text">
              <div className="flex items-center space-x-2">
                <ShieldAlert size={14} className="flex-shrink-0" />
                <span className="font-medium">{errorMsg}</span>
              </div>
              <button 
                onClick={() => setErrorMsg(null)}
                className="text-brand-textTertiary hover:text-brand-text p-1"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        <main className="flex-grow">
          {activeTab === 'upload' && (
            <UploadSection 
              onAnalyze={handleAnalyze} 
              isLoading={isLoading} 
              user={user}
              onRequireLogin={() => setShowLoginModal(true)}
            />
          )}

          {activeTab === 'dashboard' && result && (
            <Dashboard 
              result={result} 
              onBack={() => setActiveTab('upload')} 
              onDownloadPdf={handleDownloadPdf}
            />
          )}

          {activeTab === 'history' && (
            <History 
              meetings={meetings} 
              onView={handleViewMeeting} 
              onDelete={handleDeleteMeeting}
              user={user}
              onMockLogin={() => setShowLoginModal(true)}
            />
          )}

          {activeTab === 'about' && (
            <About />
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-brand-divider py-6 text-center text-xs text-brand-textMuted bg-brand-bg/50">
        <div className="container mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} Minutely. Structured meeting intelligence, zero friction.</p>
          <div className="flex space-x-4">
            <button onClick={() => setActiveTab('about')} className="hover:text-brand-text transition-colors">Documentation</button>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-brand-text transition-colors">GitHub</a>
          </div>
        </div>
      </footer>

      {/* Sign-In Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-lg border border-brand-border bg-brand-card p-6 shadow-2xl animate-fade-in text-center">
            <div className="flex items-center justify-between border-b border-brand-divider pb-3 mb-4">
              <h3 className="text-sm font-semibold text-brand-text">
                Sign In Required
              </h3>
              <button 
                onClick={() => setShowLoginModal(false)}
                className="text-brand-textTertiary hover:text-brand-text transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            <p className="text-xs text-brand-textMuted leading-relaxed mb-6">
              Sign in with your Google account to analyze meeting transcripts, save reports, and access your history.
            </p>

            <div className="flex justify-center mb-4">
              {googleClientId ? (
                <div id="google-signin-button" className="w-full flex justify-center py-1"></div>
              ) : (
                <div className="rounded border border-dashed border-brand-border bg-brand-bg/40 p-4 text-center text-xs text-brand-textMuted">
                  <p className="font-semibold text-brand-text mb-1">OAuth Key Missing</p>
                  Please add <code className="bg-brand-hover px-1 py-0.5 rounded text-[10px] font-mono text-brand-accent">GOOGLE_CLIENT_ID</code> to your <code className="bg-brand-hover px-1 py-0.5 rounded text-[10px] font-mono text-brand-accent">.env</code> file to enable Google authentication.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
