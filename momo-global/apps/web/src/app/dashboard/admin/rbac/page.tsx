'use client'

import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Badge, Separator } from '@/components/ui'
import { Shield, Users, HeadphonesIcon, User } from 'lucide-react'

const roles = [
  { name: 'Admin', icon: Shield, color: 'text-red-400', bg: 'bg-red-500/10' },
  { name: 'Manager', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  { name: 'Support', icon: HeadphonesIcon, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  { name: 'User', icon: User, color: 'text-gold', bg: 'bg-gold/10' },
]

const permissions = ['View Users', 'Edit Users', 'Delete Users', 'View Transactions', 'Refund Transactions', 'Manage Cards', 'View Analytics', 'Manage Settings', 'Manage Roles']

const defaultPerms: Record<string, string[]> = {
  Admin: permissions,
  Manager: ['View Users', 'Edit Users', 'View Transactions', 'Refund Transactions', 'View Analytics'],
  Support: ['View Users', 'View Transactions'],
  User: [],
}

export default function AdminRbacPage() {
  const [rolePerms, setRolePerms] = useState<Record<string, string[]>>(defaultPerms)

  const toggle = (role: string, perm: string) => {
    setRolePerms((prev) => {
      const current = prev[role] ?? []
      return { ...prev, [role]: current.includes(perm) ? current.filter((p) => p !== perm) : [...current, perm] }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Role-Based Access Control</h1>
        <p className="text-sm text-muted-foreground">Manage roles and permissions</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Roles & Permissions</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Permission</th>
                  {roles.map((role) => {
                    const Icon = role.icon
                    return (
                      <th key={role.name} className="text-center py-3 px-2">
                        <div className="flex items-center justify-center gap-1">
                          <Icon className={`h-4 w-4 ${role.color}`} />
                          <span className="text-white font-medium">{role.name}</span>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {permissions.map((perm, i) => (
                  <tr key={perm} className={i < permissions.length - 1 ? 'border-b border-white/5' : ''}>
                    <td className="py-3 px-2 text-white">{perm}</td>
                    {roles.map((role) => {
                      const has = rolePerms[role.name]?.includes(perm)
                      return (
                        <td key={role.name} className="text-center py-3 px-2">
                          <input
                            type="checkbox"
                            checked={has}
                            onChange={() => toggle(role.name, perm)}
                            className="h-4 w-4 rounded border-white/20 bg-midnight-light accent-gold"
                          />
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
