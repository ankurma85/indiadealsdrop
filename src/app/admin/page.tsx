'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase, isCurrentUserAdmin, getAgentJobs } from '@/lib/supabase'
import { AgentJob } from '@/lib/types'

export default function AdminDashboardPage() {
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [jobs, setJobs] = useState<AgentJob[]>([])
  const [runningAgent, setRunningAgent] = useState<string | null>(null)
  const [consoleLogs, setConsoleLogs] = useState<string>('Ready. Click any trigger to run an AI Agent...')
  const [reclassifyDryRun, setReclassifyDryRun] = useState(true)
  const [reclassifyIncludeGrocery, setReclassifyIncludeGrocery] = useState(true)

  // Check admin status first
  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await isCurrentUserAdmin()
      if (!admin) {
        router.push('/')
      } else {
        setIsAdmin(true)
        loadJobsHistory()
      }
      setLoading(false)
    }
    checkAdmin()
  }, [router])

  const loadJobsHistory = async () => {
    setLoading(true)
    const logs = await getAgentJobs()
    setJobs(logs)
    setLoading(false)
  }

  const triggerAgent = async (agentName: 'discovery' | 'validation' | 'posting') => {
    setRunningAgent(agentName)
    setConsoleLogs(prev => `${prev}\n\n[${new Date().toLocaleTimeString()}] Starting Agent: ${agentName.toUpperCase()}...`)
    
    try {
      const endpoint = `/api/agents/${agentName}`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Server error occurred during execution.')
      }

      setConsoleLogs(prev => `${prev}\n[${new Date().toLocaleTimeString()}] Agent ${agentName.toUpperCase()} completed.
Result: ${JSON.stringify(data.stats || data.message || data, null, 2)}`)
      
      // Reload history
      await loadJobsHistory()
    } catch (err: any) {
      console.error(err)
      setConsoleLogs(prev => `${prev}\n[${new Date().toLocaleTimeString()}] ❌ Failed: ${err.message}`)
    } finally {
      setRunningAgent(null)
    }
  }

  const triggerReclassify = async () => {
    setRunningAgent('reclassify')
    setConsoleLogs(prev => `${prev}\n\n[${new Date().toLocaleTimeString()}] Starting Reclassify Agent (dry-run: ${reclassifyDryRun}, includeGrocery: ${reclassifyIncludeGrocery})...`)
    try {
      const res = await fetch('/api/agents/reclassify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun: reclassifyDryRun, includeGrocery: reclassifyIncludeGrocery })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.reason || 'Server error')
      const preview = (data.preview || []).filter((r: any) => r.changed)
        .slice(0, 20)
        .map((r: any) => `  [${r.id}] ${r.title.slice(0, 40).padEnd(40)} | ${(r.oldSlug ?? 'null').padEnd(10)} → ${r.newSlug}`)
        .join('\n')
      setConsoleLogs(prev => `${prev}\n[${new Date().toLocaleTimeString()}] Reclassify ${
        reclassifyDryRun ? '(DRY RUN)' : 'COMPLETE'
      }\nTotal scanned: ${data.total} | Will update: ${data.willUpdate} | Actually updated: ${data.updated}\n${preview ? '\nSample changes:\n' + preview : '(no changes needed)'}`)
    } catch (err: any) {
      setConsoleLogs(prev => `${prev}\n[${new Date().toLocaleTimeString()}] ❌ Reclassify failed: ${err.message}`)
    } finally {
      setRunningAgent(null)
    }
  }

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleTimeString('en-IN') + ' ' + d.toLocaleDateString('en-IN')
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px', textAlign: 'center' }}>
        <p>Loading...</p>
      </div>
    )
  }

  if (!isAdmin) {
    return null
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: '16px' }}>
      <div className="section-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <h1 className="section-title">⚙️ Agent Orchestration</h1>
      </div>

      {/* Manual Triggers */}
      <div className="admin-card">
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--text2)' }}>
          Execute Automation Layer
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Agent 1 */}
          <div className="admin-job-row">
            <div className="job-meta">
              <span className="job-title">Agent 1: Discovery</span>
              <span className="job-meta" style={{ fontSize: 10, color: 'var(--text3)' }}>Crawls RSS feeds & Amazon/Flipkart listings</span>
            </div>
            <button
              onClick={() => triggerAgent('discovery')}
              disabled={runningAgent !== null}
              className="btn-sm"
            >
              {runningAgent === 'discovery' ? 'Running...' : 'Trigger'}
            </button>
          </div>

          {/* Agent 2/3/4 */}
          <div className="admin-job-row">
            <div className="job-meta">
              <span className="job-title">Agent 2 & 3: Validation & De-dup</span>
              <span className="job-meta" style={{ fontSize: 10, color: 'var(--text3)' }}>Verifies discounts, filters duplicates & writes summaries</span>
            </div>
            <button
              onClick={() => triggerAgent('validation')}
              disabled={runningAgent !== null}
              className="btn-sm"
            >
              {runningAgent === 'validation' ? 'Running...' : 'Trigger'}
            </button>
          </div>

          {/* Agent 6 */}
          <div className="admin-job-row">
            <div className="job-meta">
              <span className="job-title">Agent 6: Social Poster</span>
              <span className="job-meta" style={{ fontSize: 10, color: 'var(--text3)' }}>Formulates and auto-posts top deals to Telegram</span>
            </div>
            <button
              onClick={() => triggerAgent('posting')}
              disabled={runningAgent !== null}
              className="btn-sm"
            >
              {runningAgent === 'posting' ? 'Running...' : 'Trigger'}
            </button>
          </div>

          {/* Reclassify Categories */}
          <div className="admin-job-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <div className="job-meta">
              <span className="job-title">🏷️ Reclassify Categories</span>
              <span className="job-meta" style={{ fontSize: 10, color: 'var(--text3)' }}>Re-runs category classifier on NULL / misclassified deals</span>
            </div>
            <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text2)', alignItems: 'center', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  id="reclassify-dry-run"
                  checked={reclassifyDryRun}
                  onChange={e => setReclassifyDryRun(e.target.checked)}
                />
                Dry-run (preview only)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  id="reclassify-include-grocery"
                  checked={reclassifyIncludeGrocery}
                  onChange={e => setReclassifyIncludeGrocery(e.target.checked)}
                />
                Also re-classify Grocery deals
              </label>
              <button
                onClick={triggerReclassify}
                disabled={runningAgent !== null}
                className="btn-sm"
                id="reclassify-btn"
              >
                {runningAgent === 'reclassify' ? 'Running...' : 'Run'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Execution logs terminal console */}
      <h3 className="section-title" style={{ fontSize: 14, marginTop: 16, marginBottom: 8 }}>
        Live Execution Terminal
      </h3>
      <div className="log-console">
        {consoleLogs}
      </div>

      {/* Agent Jobs History Logs */}
      <div className="section-header" style={{ paddingLeft: 0, paddingRight: 0, marginTop: 24 }}>
        <h2 className="section-title">⏱️ Executions History</h2>
        <button onClick={loadJobsHistory} className="btn-sm" style={{ padding: '4px 10px', fontSize: 10 }}>
          🔄 Refresh
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
        {loading && jobs.length === 0 ? (
          <p style={{ color: 'var(--text3)', fontSize: 12, textAlign: 'center' }}>Loading log records...</p>
        ) : jobs.length > 0 ? (
          jobs.map(job => (
            <div key={job.id} className="comment-item" style={{ fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                <span style={{ textTransform: 'uppercase', color: 'var(--orange)' }}>
                  {job.agent_name}
                </span>
                <span className={`job-status ${job.status}`}>
                  {job.status}
                </span>
              </div>
              <p style={{ color: 'var(--text2)', marginTop: 4 }}>
                Ran at: {formatDate(job.last_run)}
              </p>
              {job.stats && Object.keys(job.stats).length > 0 && (
                <pre style={{ background: 'var(--surface2)', padding: 6, borderRadius: 4, marginTop: 6, fontSize: 10, overflowX: 'auto' }}>
                  {JSON.stringify(job.stats, null, 2)}
                </pre>
              )}
              {job.error_log && (
                <p style={{ color: 'rgb(239, 68, 68)', marginTop: 4, fontStyle: 'italic' }}>
                  Error: {job.error_log}
                </p>
              )}
            </div>
          ))
        ) : (
          <div className="empty" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 30 }}>
            <p className="empty-p" style={{ fontSize: 11 }}>No agent runs found. Trigger one above.</p>
          </div>
        )}
      </div>
    </div>
  )
}
