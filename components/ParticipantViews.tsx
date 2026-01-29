import React, { useState, useEffect } from 'react';
import { ArrowRight, CheckCircle, AlertCircle, Play } from 'lucide-react';
import { QuizConfig, Participant, Team, Question } from '../types';
import { Button, Input, Card } from './UI';
import { checkSuffixExists, saveParticipant, calculateTeam } from '../services/storage';

// --- Entry Form ---

interface EntryProps {
  onStart: (name: string, rollNo: string) => void;
}

export const EntryForm: React.FC<EntryProps> = ({ onStart }) => {
  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('NNM24AC');
  const [suffix, setSuffix] = useState('');
  const [error, setError] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation 1: Alphabets only for name
    if (!/^[a-zA-Z\s]+$/.test(name.trim())) {
      setError('Name must contain alphabets only.');
      return;
    }

    // Validation 2: Suffix format and range
    if (!/^\d{3}$/.test(suffix)) {
      setError('Roll number suffix must be exactly 3 digits.');
      return;
    }

    const suffixNum = parseInt(suffix, 10);
    // Range 001-999 (Exclude 000)
    if (suffixNum === 0) {
        setError('Roll number suffix must be between 001 and 999.');
        return;
    }

    // Validation 3: Forbidden Suffixes
    const forbiddenSuffixes = ['001', '005', '009', '010', '023', '045', '047', '058'];
    if (forbiddenSuffixes.includes(suffix)) {
      setError("This roll number is not allowed. Please enter a different 3-digit number.");
      return;
    }

    const fullRoll = `${prefix}${suffix}`;
    setIsValidating(true);

    try {
      // Validation 4: Duplicate Check (Suffix based - unique globally)
      const exists = await checkSuffixExists(suffix);
      
      if (exists) {
        setError('This roll number has already been used. Please enter a unique 3-digit number.');
      } else {
        onStart(name.trim(), fullRoll);
      }
    } catch (e) {
      setError('Connection error. Please try again.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md animate-scale-in">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-500 dark:from-indigo-300 dark:to-purple-300 mb-2 drop-shadow-sm">
            QUIZ
          </h1>
          <p className="text-gray-600 dark:text-gray-300 font-medium">Enter your details to begin the preference quiz.</p>
        </div>

        <Card className="shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input 
              label="Full Name"
              placeholder="Enter your name (Alphabets only)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Roll Number</label>
              <div className="flex gap-2">
                <select 
                  className="px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                >
                  <option value="NNM24AC">NNM24AC</option>
                  <option value="NNM25AC">NNM25AC</option>
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="000"
                  className="flex-1 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm text-gray-900 dark:text-gray-100 focus:ring-indigo-500 focus:border-indigo-500 placeholder-gray-400"
                  value={suffix}
                  onChange={(e) => setSuffix(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-1">
                Enter a unique 3-digit number (001-999).
              </p>
            </div>

            {error && (
              <div className="bg-red-50/80 dark:bg-red-900/30 border-l-4 border-red-500 p-4 rounded-sm flex items-start backdrop-blur-sm">
                <AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400 mr-2 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            <Button type="submit" fullWidth disabled={isValidating} className="flex justify-center items-center py-3 text-lg font-bold tracking-wide shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-transform">
              {isValidating ? 'Verifying...' : 'Start Quiz'} {!isValidating && <ArrowRight className="ml-2 w-5 h-5" />}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

// --- Quiz Taker ---

interface QuizProps {
  config: QuizConfig;
  participantName: string;
  participantRoll: string;
  onComplete: (team: Team) => void;
}

export const QuizTaker: React.FC<QuizProps> = ({ config, participantName, participantRoll, onComplete }) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B'>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const question = config.questions[currentIdx];
  const total = config.questions.length;

  const handleSelect = (option: 'A' | 'B') => {
    const newAnswers = { ...answers, [question.id]: option };
    setAnswers(newAnswers);

    if (currentIdx < total - 1) {
      setTimeout(() => setCurrentIdx(prev => prev + 1), 200); // Slight delay for visual feedback
    } else {
      finishQuiz(newAnswers);
    }
  };

  const finishQuiz = async (finalAnswers: Record<string, 'A' | 'B'>) => {
    setIsSubmitting(true);
    const assignedTeam = calculateTeam(finalAnswers, config.questions);
    
    const participant: Participant = {
      name: participantName,
      rollNumber: participantRoll,
      answers: finalAnswers,
      assignedTeam,
      timestamp: Date.now()
    };

    const success = await saveParticipant(participant);
    if (!success) {
      alert("There was an error saving your result. Please try again.");
      setIsSubmitting(false);
      return;
    }

    setTimeout(() => onComplete(assignedTeam), 800); // Fake processing delay for UX
  };

  if (isSubmitting) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center animate-pulse">
        <div className="w-16 h-16 border-4 border-indigo-300 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
        <h2 className="text-2xl font-bold text-gray-700 dark:text-gray-200">Analyzing Preferences...</h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Assigning your team.</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-4 py-8">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between text-sm font-medium text-gray-600 dark:text-gray-300 mb-2">
          <span>Question {currentIdx + 1} of {total}</span>
          <span>{Math.round(((currentIdx) / total) * 100)}% Completed</span>
        </div>
        <div className="w-full bg-gray-200/50 dark:bg-gray-700/50 rounded-full h-2.5 backdrop-blur-sm">
          <div 
            className="bg-indigo-600 dark:bg-indigo-500 h-2.5 rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(79,70,229,0.5)]" 
            style={{ width: `${((currentIdx) / total) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 md:gap-12 items-stretch flex-1">
        {/* Option A */}
        <div 
          onClick={() => handleSelect('A')}
          className="cursor-pointer group relative bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 border border-white/40 dark:border-white/10 hover:border-blue-400 dark:hover:border-blue-400 overflow-hidden flex flex-col"
        >
          <div className="aspect-[4/3] bg-gray-100/50 dark:bg-slate-700/50 w-full relative overflow-hidden">
             {question.imageA ? (
                <img src={question.imageA} alt="Option A" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
             ) : (
               <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50/50 dark:bg-slate-800/50">No Image</div>
             )}
             <div className="absolute top-4 left-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full font-bold text-gray-800 dark:text-white shadow-sm text-sm border border-white/20">
               Option A
             </div>
          </div>
          <div className="p-6 flex-1 flex flex-col justify-center bg-gradient-to-b from-white/30 to-blue-50/30 dark:from-slate-800/30 dark:to-blue-900/10">
            <p className="text-center text-gray-800 dark:text-gray-100 font-medium text-xl leading-relaxed drop-shadow-sm">{question.descA || "Select this option"}</p>
          </div>
        </div>

        {/* Option B */}
        <div 
          onClick={() => handleSelect('B')}
          className="cursor-pointer group relative bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-2xl shadow-lg hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 border border-white/40 dark:border-white/10 hover:border-orange-400 dark:hover:border-orange-400 overflow-hidden flex flex-col"
        >
           <div className="aspect-[4/3] bg-gray-100/50 dark:bg-slate-700/50 w-full relative overflow-hidden">
             {question.imageB ? (
                <img src={question.imageB} alt="Option B" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
             ) : (
               <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50/50 dark:bg-slate-800/50">No Image</div>
             )}
             <div className="absolute top-4 left-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-full font-bold text-gray-800 dark:text-white shadow-sm text-sm border border-white/20">
               Option B
             </div>
          </div>
          <div className="p-6 flex-1 flex flex-col justify-center bg-gradient-to-b from-white/30 to-orange-50/30 dark:from-slate-800/30 dark:to-orange-900/10">
            <p className="text-center text-gray-800 dark:text-gray-100 font-medium text-xl leading-relaxed drop-shadow-sm">{question.descB || "Select this option"}</p>
          </div>
        </div>
      </div>
      
      <div className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm font-medium backdrop-blur-sm py-1 px-4 rounded-full bg-white/20 dark:bg-black/20 inline-block mx-auto border border-white/10">
        Select the image that resonates with you most to proceed.
      </div>
    </div>
  );
};