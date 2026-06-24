'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from '@/components/ui'
import { useUIStore } from '@/stores'
import { Shield, Plus, Save, Users } from 'lucide-react'
import Link from 'next/link'

const roles = ['Admin', 'Moderator', 'Support Agent', 'Compliance Officer', 'Viewer']
const permissions = [
  'View Users', 'Edit Users', 'Delete Users', 'View Transactions', 'Approve Transactions',
  'Reject Transactions', 'Manage Cards', 'Freeze Cards', 'Manage KYC', 'Manage Fraud Rules',
  'View Analytics', 'Manage Providers', 'Manage Fees', 'Manage Roles', 'View Logs',
  'Export Data', 'Manage Settings', 'Send Notifications',
]

const defaultMatrix: Record<string, Record<string, boolean>> = {
  'Admin': Object.fromEntries(permissions.map((p) => [p, true])),
  'Moderator': Object.fromEntries(permissions.map((p) => [p, ['View Users', 'View Transactions', 'View Analytics', 'View Logs', 'Manage KYC'].includes(p) || false])),
  'Support Agent': Object.fromEntries(permissions.map((p) => [p, ['View Users', 'View Transactions', 'Manage KYC', 'Send Notifications'].includes(p) || false])),
  'Compliance Officer': Object.fromEntries(permissions.map((p) => [p, ['View Users', 'View Transactions', 'Manage KYC', 'View Analytics', 'Manage Fraud Rules', 'Export Data'].includes(p) || false])),
  'Viewer': Object.fromEntries(permissions.map((p) => [p, ['View Users', 'View Transactions', 'View Analytics', 'View Logs'].includes(p) || false])),
}

export default function AdminRbacPage() {
  const [matrix, setMatrix] = useState(defaultMatrix)
  const addToast = useUIStore((s) => s.addToast)

  const toggle = (role: string, perm: string) => {
    setMatrix((prev) => ({
      ...prev,
      [role]: { ...prev[role], [perm]: !prev[role][perm] },
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Roles & Permissions</h1>
          <p className="text-sm text-muted-foreground">Manage roles and access control across the platform</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" className="gap-1"><Plus className="h-3 w-3" /> Add Role</Button>
          <Button size="sm" variant="outline" className="gap-1" onClick={() => addToast({ type: 'success', title: 'Permissions saved' })}>
            <Save className="h-3 w-3" /> Save Changes
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left p-3 text-muted-foreground font-medium sticky left-0 bg-midnight z-10 min-w-[140px]">Permission</th>
                {roles.map((role) => (
                  <th key={role} className="p-3 text-center text-muted-foreground font-medium min-w-[110px]">{role}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {permissions.map((perm) => (
                <tr key={perm} className="border-b border-white/5 hover:bg-white/5">
                  <td className="p-3 text-white sticky left-0 bg-midnight">{perm}</td>
                  {roles.map((role) => (
                    <td key={role} className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={matrix[role][perm]}
                        onChange={() => toggle(role, perm)}
                        className="h-4 w-4 rounded border-white/20 accent-gold"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Role assignments affect <span className="text-white font-medium">24</span> admin users</span>
          </div>
          <Link href="/admin/users">
            <Button variant="outline" size="sm">Manage Users</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
