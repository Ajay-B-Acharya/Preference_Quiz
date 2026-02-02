import React, { useState, useEffect } from 'react';
import { Lock, Unlock, CheckCircle, Moon, Sun, Database } from 'lucide-react';
import { useTheme } from 'next-themes';
import { ViewState, QuizConfig, Team } from './types';
import { getQuizConfig } from './services/storage';
import { Button, Input, Modal, Card } from './components/UI';
import { AdminDashboard } from './components/AdminViews';
import { EntryForm, QuizTaker } from './components/ParticipantViews';
import ShaderBackground from './components/ui/shader-background';

const PASSWORD = "Anishgay@420";

const App: React.FC = () => {
  const { theme, setTheme } = useTheme();
  const [view, setView] = useState<ViewState>('HOME');
  const [config, setConfig] = useState<QuizConfig>({ questions: [] });
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  
  // Current Participant State
  const [participantInfo, setParticipantInfo] = useState<{name: string, roll: string, team?: Team} | null>(null);

  // Load config on mount
  useEffect(() => {
    const loadData = async () => {
      setLoadingConfig(true);
      const loadedConfig = await getQuizConfig();
      setConfig(loadedConfig);
      setLoadingConfig(false);
    };
    loadData();
  }, []);

  const handleAdminUnlock = () => {
    if (adminPasswordInput === PASSWORD) {
      setView('ADMIN_DASHBOARD');
      setIsAdminModalOpen(false);
      setAdminPasswordInput('');
    } else {
      alert('Incorrect Password');
    }
  };

  const handleStartQuiz = (name: string, roll: string) => {
    if (config.questions.length === 0) {
      alert('The quiz is not configured yet. Please ask an admin to set up the questions.');
      return;
    }
    setParticipantInfo({ name, roll });
    setView('QUIZ');
  };

  const handleQuizComplete = (team: Team) => {
    if (participantInfo) {
      setParticipantInfo(prev => prev ? ({ ...prev, team }) : null);
    }
    setView('COMPLETED');
  };

  const handleUpdateConfig = (newConfig: QuizConfig) => {
    setConfig(newConfig);
  };

  const renderContent = () => {
    if (loadingConfig) {
      return (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
          <span className="ml-3 text-white font-medium">Connecting to Database...</span>
        </div>
      );
    }

    switch (view) {
      case 'ADMIN_DASHBOARD':
        return (
          <AdminDashboard 
            config={config} 
            onUpdateConfig={handleUpdateConfig}
            onLogout={() => setView('HOME')}
          />
        );
      
      case 'QUIZ':
        if (!participantInfo) return <div onClick={() => setView('HOME')} className="text-white cursor-pointer mt-10 text-center">Error: No participant data. Click to reset.</div>;
        return (
          <QuizTaker 
            config={config}
            participantName={participantInfo.name}
            participantRoll={participantInfo.roll}
            onComplete={handleQuizComplete}
          />
        );

      case 'COMPLETED':
        return (
          <div className="flex-1 flex items-center justify-center p-4">
            <Card className="max-w-lg w-full text-center p-10 animate-scale-in">
              <div className="w-20 h-20 bg-green-100/50 rounded-full flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-3xl font-bold text-gray-800 dark:text-white mb-4">Quiz Completed!</h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                Thank you, <span className="font-semibold text-gray-900 dark:text-white">{participantInfo?.name}</span>. 
                Your preferences have been recorded.
              </p>

              {participantInfo?.team && (
                <div className={`mb-8 py-6 px-4 rounded-xl border backdrop-blur-md transition-all ${
                  participantInfo.team === Team.A 
                    ? "bg-blue-100/40 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200" 
                    : "bg-orange-100/40 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 text-orange-800 dark:text-orange-200"
                }`}>
                  <p className="text-xs uppercase tracking-widest font-bold opacity-70 mb-2">Your Assigned Team</p>
                  <div className="text-4xl font-black tracking-tight">{participantInfo.team}</div>
                </div>
              )}

              <Button onClick={() => { setParticipantInfo(null); setView('HOME'); }} fullWidth>
                Return to Home
              </Button>
            </Card>
          </div>
        );

      case 'HOME':
      default:
        return (
          <div className="flex-1 flex flex-col">
            {/* Admin Lock Button & Theme Toggle */}
            <div className="fixed top-4 right-4 z-50 flex gap-2">
              <button 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="bg-white/30 dark:bg-slate-800/30 backdrop-blur-md p-2 rounded-full shadow-lg text-gray-600 dark:text-yellow-400 hover:bg-white/50 dark:hover:bg-slate-700/50 hover:scale-110 transition-all border border-white/20"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button 
                onClick={() => setIsAdminModalOpen(true)}
                className="bg-white/30 dark:bg-slate-800/30 backdrop-blur-md p-2 rounded-full shadow-lg text-gray-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-700/50 hover:text-indigo-600 dark:hover:text-indigo-400 hover:scale-110 transition-all border border-white/20"
                title="Admin Access"
              >
                <Lock className="w-5 h-5" />
              </button>
            </div>

            <EntryForm onStart={handleStartQuiz} />
          </div>
        );
    }
  };

  return (
    <div className="font-sans text-gray-900 dark:text-gray-100 transition-colors duration-300 relative min-h-screen overflow-hidden">
      {/* Global Shader Background */}
      <ShaderBackground />
      
      {/* Main Content Wrapper */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {renderContent()}
      </div>

      {/* Admin Login Modal */}
      <Modal 
        isOpen={isAdminModalOpen} 
        onClose={() => setIsAdminModalOpen(false)} 
        title="Admin Access"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Enter the administrator password to configure the quiz and view results.</p>
          <Input 
            type="password" 
            placeholder="Enter Password" 
            value={adminPasswordInput}
            onChange={(e) => setAdminPasswordInput(e.target.value)}
            autoFocus
          />
          <div className="flex justify-end space-x-2 pt-2">
            <Button variant="secondary" onClick={() => setIsAdminModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAdminUnlock} className="flex items-center">
              <Unlock className="w-4 h-4 mr-2" /> Unlock
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default App;