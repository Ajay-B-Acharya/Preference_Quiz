export enum Team {
  A = 'Team A',
  B = 'Team B'
}

export interface Question {
  id: string;
  imageA: string; // Base64 data URL
  descA: string;
  imageB: string; // Base64 data URL
  descB: string;
  teamMapA: Team;
  teamMapB: Team;
}

export interface Participant {
  name: string;
  rollNumber: string;
  answers: Record<string, 'A' | 'B'>; // questionId -> selected option
  assignedTeam: Team;
  timestamp: number;
}

export interface QuizConfig {
  questions: Question[];
}

export type ViewState = 'HOME' | 'QUIZ' | 'COMPLETED' | 'ADMIN_LOGIN' | 'ADMIN_DASHBOARD';
