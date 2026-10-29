import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

export const isLiveSupabase = Boolean(
  supabaseUrl && 
  supabaseKey && 
  !supabaseUrl.includes('your-project') &&
  supabaseUrl.startsWith('http')
);

let client = null;

if (isLiveSupabase) {
  client = createClient(supabaseUrl, supabaseKey);
  console.log(' Connected to Live Supabase at:', supabaseUrl);
} else {
  console.log('⚡ No live Supabase credentials configured in server/.env.');
  console.log('⚡ BookNest is running with its integrated Zero-Setup In-Memory Library Store.');
}

export const supabase = client;
