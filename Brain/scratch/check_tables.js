const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  console.log('Checking database connection to:', supabaseUrl);
  
  // Try fetching categories which is a standard table
  const { data: catData, error: catError } = await supabase
    .from('categories')
    .select('slug, name')
    .limit(5);

  if (catError) {
    console.error('Error querying categories:', catError.message);
  } else {
    console.log('Categories query successful. Categories:', catData);
  }

  // Try checking deals
  const { data: dealsData, error: dealsError } = await supabase
    .from('deals')
    .select('id, title')
    .limit(5);

  if (dealsError) {
    console.error('Error querying deals:', dealsError.message);
  } else {
    console.log('Deals query successful. Deals:', dealsData);
  }
}

check();
