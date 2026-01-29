import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Upload, Users, BarChart3, Settings, LogOut, AlertTriangle, Save, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { QuizConfig, Question, Team, Participant } from '../types';
import { Button, Input, Card } from './UI';
import { saveQuizConfig, getParticipants } from '../services/storage';

interface AdminDashboardProps {
  config: QuizConfig;
  onUpdateConfig: (newConfig: QuizConfig) => void;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ config, onUpdateConfig, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'setup' | 'analysis'>('setup');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  useEffect(() => {
    if (activeTab === 'analysis') {
      const fetchP = async () => {
        setLoadingParticipants(true);
        const data = await getParticipants();
        setParticipants(data);
        setLoadingParticipants(false);
      };
      fetchP();
    }
  }, [activeTab]);

  return (
    <div className="flex flex-col w-full min-h-screen">
      <header className="bg-indigo-900/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-indigo-500/30 text-white sticky top-0 z-30 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Settings className="w-6 h-6 text-indigo-300" />
            <h1 className="text-xl font-bold tracking-tight text-white">Admin Dashboard</h1>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={() => setActiveTab('setup')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'setup' ? 'bg-indigo-500/50 text-white shadow-sm ring-1 ring-indigo-400/50' : 'text-indigo-200 hover:bg-indigo-800/50 hover:text-white'}`}
            >
              Quiz Setup
            </button>
            <button
              onClick={() => setActiveTab('analysis')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'analysis' ? 'bg-indigo-500/50 text-white shadow-sm ring-1 ring-indigo-400/50' : 'text-indigo-200 hover:bg-indigo-800/50 hover:text-white'}`}
            >
              Analysis
            </button>
            <button onClick={onLogout} className="flex items-center space-x-1 text-red-300 hover:text-red-100 ml-4 transition-colors">
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'setup' ? (
          <QuizSetup config={config} onSave={onUpdateConfig} />
        ) : (
          loadingParticipants ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : (
            <Analysis participants={participants} questions={config.questions} />
          )
        )}
      </main>
    </div>
  );
};

// --- SECTION 1: Quiz Setup ---

const QuizSetup: React.FC<{ config: QuizConfig; onSave: (c: QuizConfig) => void }> = ({ config, onSave }) => {
  const [questions, setQuestions] = useState<Question[]>(config.questions);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state with props if props change (e.g. after reload)
  useEffect(() => {
    setQuestions(config.questions);
  }, [config]);

  const handleAddQuestion = () => {
    const newQ: Question = {
      id: Date.now().toString(),
      imageA: '',
      descA: '',
      imageB: '',
      descB: '',
      teamMapA: Team.A,
      teamMapB: Team.B
    };
    setQuestions([...questions, newQ]);
    setIsDirty(true);
  };

  const handleRemoveQuestion = (id: string) => {
    if (confirm('Are you sure you want to delete this question?')) {
      setQuestions(questions.filter(q => q.id !== id));
      setIsDirty(true);
    }
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, ...updates } : q));
    setIsDirty(true);
  };

  const handleImageUpload = (id: string, field: 'imageA' | 'imageB', file: File | null) => {
    if (!file) return;
    
    // Size check (Limit to ~500KB to ensure smooth DB writes with base64)
    if (file.size > 500 * 1024) {
      alert('File too large! Please use an image under 500KB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      updateQuestion(id, { [field]: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const newConfig = { questions };
    const success = await saveQuizConfig(newConfig);
    if (success) {
      onSave(newConfig);
      setIsDirty(false);
      alert('Quiz configuration saved to database successfully!');
    }
    setIsSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white/60 dark:bg-slate-900/60 backdrop-blur-md p-4 rounded-xl shadow-lg border border-white/20 dark:border-white/10">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Configure Questions</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Add questions, upload images, and set team mappings.</p>
        </div>
        <div className="flex space-x-3">
           <Button onClick={handleAddQuestion} variant="secondary" className="flex items-center">
            <Plus className="w-4 h-4 mr-2" /> Add Question
          </Button>
          <Button onClick={handleSave} disabled={!isDirty || isSaving} className="flex items-center">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} 
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {questions.length === 0 && (
        <div className="text-center py-20 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400">No questions added yet. Click "Add Question" to start.</p>
        </div>
      )}

      <div className="grid gap-8">
        {questions.map((q, index) => (
          <Card key={q.id} title={`Question ${index + 1}`} className="relative">
            <button 
              onClick={() => handleRemoveQuestion(q.id)}
              className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors"
              title="Delete Question"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            <div className="grid md:grid-cols-2 gap-8 mt-4">
              {/* Option A */}
              <div className="bg-blue-50/50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-100 dark:border-blue-800/50">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-blue-800 dark:text-blue-300">Option A</span>
                  <select 
                    className="text-sm border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 rounded-md shadow-sm dark:text-gray-200"
                    value={q.teamMapA}
                    onChange={(e) => updateQuestion(q.id, { teamMapA: e.target.value as Team })}
                  >
                    <option value={Team.A}>Maps to {Team.A}</option>
                    <option value={Team.B}>Maps to {Team.B}</option>
                  </select>
                </div>
                
                <div className="aspect-video bg-gray-200 dark:bg-slate-800 rounded-md mb-3 flex items-center justify-center overflow-hidden relative group border border-gray-300 dark:border-gray-700">
                  {q.imageA ? (
                    <img src={q.imageA} alt="Option A" className="w-full h-full object-cover" />
                  ) : (
                    <Upload className="w-8 h-8 text-gray-400" />
                  )}
                   <input 
                    type="file" 
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => handleImageUpload(q.id, 'imageA', e.target.files?.[0] || null)}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center pointer-events-none">
                     <span className="text-white opacity-0 group-hover:opacity-100 font-medium bg-black/60 px-2 py-1 rounded text-xs backdrop-blur-sm">Click to Upload</span>
                  </div>
                </div>

                <Input 
                  placeholder="Description for Option A" 
                  value={q.descA}
                  onChange={(e) => updateQuestion(q.id, { descA: e.target.value })}
                />
              </div>

              {/* Option B */}
              <div className="bg-orange-50/50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-100 dark:border-orange-800/50">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-orange-800 dark:text-orange-300">Option B</span>
                  <select 
                    className="text-sm border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 rounded-md shadow-sm dark:text-gray-200"
                    value={q.teamMapB}
                    onChange={(e) => updateQuestion(q.id, { teamMapB: e.target.value as Team })}
                  >
                    <option value={Team.A}>Maps to {Team.A}</option>
                    <option value={Team.B}>Maps to {Team.B}</option>
                  </select>
                </div>
                
                 <div className="aspect-video bg-gray-200 dark:bg-slate-800 rounded-md mb-3 flex items-center justify-center overflow-hidden relative group border border-gray-300 dark:border-gray-700">
                  {q.imageB ? (
                    <img src={q.imageB} alt="Option B" className="w-full h-full object-cover" />
                  ) : (
                    <Upload className="w-8 h-8 text-gray-400" />
                  )}
                   <input 
                    type="file" 
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => handleImageUpload(q.id, 'imageB', e.target.files?.[0] || null)}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center pointer-events-none">
                     <span className="text-white opacity-0 group-hover:opacity-100 font-medium bg-black/60 px-2 py-1 rounded text-xs backdrop-blur-sm">Click to Upload</span>
                  </div>
                </div>

                <Input 
                  placeholder="Description for Option B" 
                  value={q.descB}
                  onChange={(e) => updateQuestion(q.id, { descB: e.target.value })}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// --- SECTION 2: Analysis ---

const Analysis: React.FC<{ participants: Participant[]; questions: Question[] }> = ({ participants, questions }) => {
  const teamA = participants.filter(p => p.assignedTeam === Team.A);
  const teamB = participants.filter(p => p.assignedTeam === Team.B);

  // Stats for charts
  const questionStats = questions.map((q, index) => {
    let countA = 0;
    let countB = 0;
    participants.forEach(p => {
      // Handle legacy/localstorage format if any, though Supabase is standardized
      const ans = p.answers[q.id];
      if (ans === 'A') countA++;
      else if (ans === 'B') countB++;
    });
    return {
      name: `Q${index + 1}`,
      SelectionA: countA,
      SelectionB: countB,
      total: countA + countB
    };
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-indigo-500/90 to-purple-600/90 backdrop-blur-sm text-white rounded-xl shadow-lg p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-100 text-sm font-medium">Total Participants</p>
              <h3 className="text-4xl font-bold mt-1">{participants.length}</h3>
            </div>
            <Users className="w-10 h-10 text-indigo-200 opacity-50" />
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-500/90 to-cyan-500/90 backdrop-blur-sm text-white rounded-xl shadow-lg p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">{Team.A}</p>
              <h3 className="text-4xl font-bold mt-1">{teamA.length}</h3>
            </div>
            <div className="w-10 h-10 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-lg font-bold">A</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-orange-500/90 to-red-500/90 backdrop-blur-sm text-white rounded-xl shadow-lg p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">{Team.B}</p>
              <h3 className="text-4xl font-bold mt-1">{teamB.length}</h3>
            </div>
             <div className="w-10 h-10 rounded-full bg-white bg-opacity-20 flex items-center justify-center text-lg font-bold">B</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-1 gap-8">
        <Card title="Question Selection Analysis" className="min-h-[400px]">
           <ResponsiveContainer width="100%" height={350}>
            <BarChart data={questionStats} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#8884d840" />
              <XAxis dataKey="name" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
              />
              <Legend />
              <Bar dataKey="SelectionA" name="Selected Image A" fill="#6366f1" radius={[4, 4, 0, 0]} />
              <Bar dataKey="SelectionB" name="Selected Image B" fill="#f97316" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Team Lists */}
      <div className="grid md:grid-cols-2 gap-8">
        <TeamList title={Team.A} members={teamA} color="blue" />
        <TeamList title={Team.B} members={teamB} color="orange" />
      </div>
    </div>
  );
};

const TeamList: React.FC<{ title: string; members: Participant[]; color: 'blue' | 'orange' }> = ({ title, members, color }) => {
  const headerClass = color === 'blue' ? 'bg-blue-100/50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200' : 'bg-orange-100/50 dark:bg-orange-900/30 text-orange-800 dark:text-orange-200';
  const borderColor = color === 'blue' ? 'border-blue-200 dark:border-blue-800' : 'border-orange-200 dark:border-orange-800';
  
  return (
    <Card className="h-full">
      <div className={`px-4 py-3 -m-6 mb-4 ${headerClass} border-b ${borderColor} flex justify-between items-center`}>
        <h3 className="font-bold text-lg">{title}</h3>
        <span className="bg-white/50 dark:bg-black/20 px-2 py-1 rounded text-sm font-mono backdrop-blur-sm">{members.length} members</span>
      </div>
      <div className="overflow-y-auto max-h-96 pr-2 custom-scrollbar">
        <table className="min-w-full text-sm text-left">
          <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-gray-50/50 dark:bg-slate-800/50 sticky top-0 backdrop-blur-sm">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2 text-right">Roll No</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {members.map((p, i) => (
              <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors">
                <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-200">{p.name}</td>
                <td className="px-4 py-2 text-right text-gray-500 dark:text-gray-400 font-mono">{p.rollNumber}</td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={2} className="px-4 py-8 text-center text-gray-400 italic">No members assigned yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};