import { autoClassifyCategory } from './src/lib/ai'
import { config } from 'dotenv'

// load environment variables to get GEMINI_API_KEY
config({ path: '.env.local' })

async function run() {
  const tests = [
    { title: 'Water Purifier RO System', description: 'Kent brand water purifier' },
    { title: 'Mi Earbuds Pro', description: '' },
    { title: 'Saree', description: 'Beautiful silk saree for women' },
    { title: 'Creatine Monohydrate', description: 'Muscle building supplement' }
  ]

  for (const t of tests) {
    console.log(`Testing: ${t.title}`)
    const cat = await autoClassifyCategory(t.title, t.description)
    console.log(`Result: ${cat}\n`)
  }
}

run()
