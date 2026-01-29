import { createClient } from '@supabase/supabase-js';

// TODO: REPLACE THESE WITH YOUR ACTUAL SUPABASE PROJECT CREDENTIALS
const SUPABASE_URL = 'https://vjmtujmtddybowkzrlee.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqbXR1am10ZGR5Ym93a3pybGVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2OTYzMDUsImV4cCI6MjA4NTI3MjMwNX0.x9oaqJFT7sXUN4DdBznwoIg1m-YDMnKT6KFwdPacluM';

let client: any;

try {
  // Validate URL to prevent "Failed to construct 'URL': Invalid URL" error
  // which occurs if the placeholder string is used directly.
  if (!SUPABASE_URL || !SUPABASE_URL.startsWith('http')) {
    console.warn('Supabase URL is invalid or not configured. Using mock client.');
    throw new Error('Invalid Supabase URL');
  }
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (error) {
  // Mock client to prevent runtime crashes when Supabase is not configured.
  // This allows the UI to render, though data operations will fail or return empty.
  const mockChain = {
    select: () => mockChain,
    order: () => Promise.resolve({ data: [], error: { message: 'Supabase not configured' } }),
    eq: () => mockChain,
    single: () => Promise.resolve({ data: null, error: { message: 'Supabase not configured' } }),
    insert: () => Promise.resolve({ error: { message: 'Supabase not configured' } }),
    delete: () => mockChain,
    neq: () => Promise.resolve({ error: { message: 'Supabase not configured' } }),
    upsert: () => Promise.resolve({ error: { message: 'Supabase not configured' } }),
    like: () => mockChain,
    limit: () => Promise.resolve({ data: [], error: { message: 'Supabase not configured' } }),
  };

  client = {
    from: () => mockChain
  };
}

export const supabase = client;

/* 
  === SUPABASE SQL SETUP INSTRUCTIONS ===
  
  Go to the SQL Editor in your Supabase dashboard and run the following script 
  to create the necessary tables:

  -- 1. Create Questions Table
  create table if not exists questions (
    id text primary key,
    image_a text,
    desc_a text,
    image_b text,
    desc_b text,
    team_map_a text,
    team_map_b text,
    created_at timestamptz default now()
  );

  -- 2. Create Participants Table
  create table if not exists participants (
    roll_number text primary key,
    name text,
    answers jsonb,
    assigned_team text,
    timestamp bigint,
    created_at timestamptz default now()
  );

  -- 3. Enable Row Level Security (RLS) - Optional for dev, recommended for prod
  -- For this demo, we will allow public access, but you should configure policies
  alter table questions enable row level security;
  alter table participants enable row level security;
  
  create policy "Public Select Questions" on questions for select using (true);
  create policy "Public Insert Questions" on questions for insert with check (true);
  create policy "Public Update Questions" on questions for update using (true);
  create policy "Public Delete Questions" on questions for delete using (true);

  create policy "Public Select Participants" on participants for select using (true);
  create policy "Public Insert Participants" on participants for insert with check (true);
*/
