'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

interface Node {
  id: string
  title: string
  content: string
  status: string
  superseded_by: string | null
  created_by: string
  created_at: string
}

interface AuditEntry {
  id: string
  action: string
  old_value: string
  new_value: string
  actor_id: string
  reason: string
  timestamp: string
}

export default function Home() {
  const [nodes, setNodes] = useState<Node[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [selectedActor, setSelectedActor] = useState('U-MEERA')
  const [revokeStatus, setRevokeStatus] = useState<any>(null)

  useEffect(() => {
    fetchNodes()
    fetchAudit()
  }, [])

  async function fetchNodes() {
    const { data } = await supabase.from('knowledge_nodes').select('*').order('created_at', { ascending: false })
    if (data) setNodes(data)
  }

  async function fetchAudit() {
    const { data } = await supabase.from('audit_log').select('*').order('timestamp', { ascending: false }).limit(20)
    if (data) setAudit(data)
  }

  async function handleSupersede(oldNodeId: string, newContent: string) {
    const res = await fetch('http://localhost:8000/supersede', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        old_node_id: oldNodeId,
        new_content: newContent,
        actor_id: selectedActor,
        reason: 'Protocol update'
      })
    })
    if (res.ok) {
      fetchNodes()
      fetchAudit()
      alert('Supersede successful')
    } else {
      const err = await res.json()
      alert(err.detail)
    }
  }

  async function testRevoke() {
    const res = await fetch('http://localhost:8000/revoke-test')
    const data = await res.json()
    setRevokeStatus(data)
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">BRAHMO Data Integrity — Append-Only Architecture</h1>
      <div className="mb-4">
        <label className="font-semibold">Current User: </label>
        <select value={selectedActor} onChange={e => setSelectedActor(e.target.value)} className="border p-1">
          <option value="U-MEERA">Dr. Meera (HOD)</option>
          <option value="U-SURESH">Admin Suresh</option>
          <option value="U-VIKRAM">Dr. Vikram</option>
        </select>
      </div>

      {/* REVOKE Verification Panel */}
      <div className="bg-gray-100 p-4 rounded mb-6">
        <h2 className="text-xl font-bold">🔒 DATABASE-LEVEL PROTECTION VERIFICATION</h2>
        <button onClick={testRevoke} className="bg-blue-600 text-white px-4 py-1 rounded mt-2">Run REVOKE Test</button>
        {revokeStatus && (
          <pre className="mt-2 bg-white p-2 border rounded">{JSON.stringify(revokeStatus, null, 2)}</pre>
        )}
      </div>

      {/* Knowledge Nodes */}
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <h2 className="text-xl font-bold mb-2">Knowledge Nodes</h2>
          {nodes.map(node => (
            <div key={node.id} className="border p-3 rounded mb-2">
              <div className="font-bold">{node.title} <span className="text-sm text-gray-500">({node.id})</span></div>
              <div className="text-sm">Status: 
                <span className={`ml-1 px-2 rounded ${
                  node.status === 'ACTIVE' ? 'bg-green-200' : 
                  node.status === 'SUPERSEDED' ? 'bg-gray-400' :
                  node.status === 'LEGAL_HOLD' ? 'bg-red-200' : 'bg-yellow-200'
                }`}>{node.status}</span>
              </div>
              <div className="text-sm line-clamp-2">{node.content}</div>
              <div className="mt-2 space-x-2">
                <button 
                  onClick={() => {
                    const newContent = prompt('Enter new content:', node.content)
                    if (newContent) handleSupersede(node.id, newContent)
                  }}
                  className="bg-blue-500 text-white px-2 py-1 rounded text-sm"
                  disabled={node.status === 'LEGAL_HOLD' || node.status === 'SUPERSEDED'}
                >
                  Supersede
                </button>
                {selectedActor === 'U-SURESH' && node.status !== 'LEGAL_HOLD' && (
                  <button 
                    onClick={async () => {
                      const reason = prompt('Reason for legal hold:')
                      if (reason) {
                        await fetch(`http://localhost:8000/legal-hold/${node.id}?admin_id=U-SURESH&reason=${encodeURIComponent(reason)}`, { method: 'POST' })
                        fetchNodes()
                        fetchAudit()
                      }
                    }}
                    className="bg-red-500 text-white px-2 py-1 rounded text-sm"
                  >
                    Legal Hold
                  </button>
                )}
                {selectedActor === 'U-SURESH' && node.status === 'LEGAL_HOLD' && (
                  <button 
                    onClick={async () => {
                      await fetch(`http://localhost:8000/legal-hold/${node.id}?admin_id=U-SURESH`, { method: 'DELETE' })
                      fetchNodes()
                      fetchAudit()
                    }}
                    className="bg-green-500 text-white px-2 py-1 rounded text-sm"
                  >
                    Release Hold
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Audit Trail */}
        <div>
          <h2 className="text-xl font-bold mb-2">Audit Trail (append-only)</h2>
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {audit.map(entry => (
              <div key={entry.id} className="border-l-4 border-gray-400 pl-3 text-sm">
                <div className="font-mono text-xs">{new Date(entry.timestamp).toLocaleString()} | {entry.action} | {entry.actor_id}</div>
                <div className="text-gray-700">Old: {entry.old_value?.substring(0, 80)}...</div>
                <div className="text-gray-700">New: {entry.new_value?.substring(0, 80)}...</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}