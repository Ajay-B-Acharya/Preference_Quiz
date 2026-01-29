import { QuizConfig, Participant, Team, Question } from '../types';
import { supabase } from './supabase';

// Default initial config
const DEFAULT_CONFIG: QuizConfig = {
  questions: []
};

// --- Config / Questions ---

export const getQuizConfig = async (): Promise<QuizConfig> => {
  try {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Supabase fetch config error:', error);
      return DEFAULT_CONFIG;
    }

    // Map snake_case DB columns to camelCase types
    const questions: Question[] = (data || []).map((row: any) => ({
      id: row.id,
      imageA: row.image_a,
      descA: row.desc_a,
      imageB: row.image_b,
      descB: row.desc_b,
      teamMapA: row.team_map_a as Team,
      teamMapB: row.team_map_b as Team,
    }));

    return { questions };
  } catch (e) {
    console.error('Failed to load config', e);
    return DEFAULT_CONFIG;
  }
};

export const saveQuizConfig = async (config: QuizConfig): Promise<boolean> => {
  try {
    // 1. Delete all existing questions to ensure clean state (simple sync approach)
    // In a production app, you might want to upsert or handle diffs.
    const { error: deleteError } = await supabase
      .from('questions')
      .delete()
      .neq('id', 'placeholder_impossible_id'); // Delete all rows.

    if (deleteError) {
      console.error('Error clearing old config:', deleteError);
      // Proceeding anyway might duplicate, but for now we assume it works or we use upsert below
    }

    if (config.questions.length === 0) return true;

    // 2. Insert new questions
    const rows = config.questions.map(q => ({
      id: q.id,
      image_a: q.imageA,
      desc_a: q.descA,
      image_b: q.imageB,
      desc_b: q.descB,
      team_map_a: q.teamMapA,
      team_map_b: q.teamMapB,
      created_at: new Date().toISOString()
    }));

    const { error: insertError } = await supabase
      .from('questions')
      .upsert(rows);

    if (insertError) {
      console.error('Error saving config:', insertError);
      alert('Failed to save to database. Check console for details.');
      return false;
    }

    return true;
  } catch (e) {
    console.error('Failed to save config', e);
    return false;
  }
};

// --- Participants ---

export const getParticipants = async (): Promise<Participant[]> => {
  try {
    const { data, error } = await supabase
      .from('participants')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase fetch participants error:', error);
      return [];
    }

    return (data || []).map((row: any) => ({
      name: row.name,
      rollNumber: row.roll_number,
      answers: row.answers,
      assignedTeam: row.assigned_team as Team,
      timestamp: parseInt(row.timestamp) || 0
    }));
  } catch (e) {
    return [];
  }
};

export const checkParticipantExists = async (rollNumber: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('participants')
      .select('roll_number')
      .eq('roll_number', rollNumber)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "Row not found"
      console.error('Error checking participant:', error);
    }
    
    return !!data;
  } catch (e) {
    return false;
  }
};

export const checkSuffixExists = async (suffix: string): Promise<boolean> => {
  try {
    // Check if ANY roll number ends with this suffix
    const { data, error } = await supabase
      .from('participants')
      .select('roll_number')
      .like('roll_number', `%${suffix}`)
      .limit(1);

    if (error) {
      if (error.code !== 'PGRST116') {
         console.error('Error checking suffix:', error);
      }
      return false;
    }
    
    return data && data.length > 0;
  } catch (e) {
    return false;
  }
};

export const saveParticipant = async (participant: Participant): Promise<boolean> => {
  try {
    const row = {
      roll_number: participant.rollNumber,
      name: participant.name,
      answers: participant.answers,
      assigned_team: participant.assignedTeam,
      timestamp: participant.timestamp
    };

    const { error } = await supabase
      .from('participants')
      .insert(row);

    if (error) {
      console.error('Failed to save participant:', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('Failed to save participant', e);
    return false;
  }
};

// --- Utils ---

export const calculateTeam = (answers: Record<string, 'A' | 'B'>, questions: Question[]): Team => {
  let scoreA = 0;
  let scoreB = 0;

  questions.forEach(q => {
    const selection = answers[q.id];
    if (selection === 'A') {
      if (q.teamMapA === Team.A) scoreA++;
      else scoreB++;
    } else if (selection === 'B') {
      if (q.teamMapB === Team.B) scoreB++;
      else scoreA++;
    }
  });

  // Tie breaker -> Default Team A
  return scoreA >= scoreB ? Team.A : Team.B;
};
