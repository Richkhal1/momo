'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Badge } from '@/components/ui'
import { useUIStore } from '@/stores'
import { FileText, Upload, CheckCircle, Clock, XCircle } from 'lucide-react'

const documents = [
  { name: 'Government ID', description: 'Passport or Driver\'s License', status: 'verified', icon: CheckCircle, color: 'text-emerald-400' },
  { name: 'Proof of Address', description: 'Utility bill or bank statement', status: 'pending', icon: Clock, color: 'text-yellow-400' },
  { name: 'Selfie Verification', description: 'Clear photo of yourself', status: 'missing', icon: XCircle, color: 'text-red-400' },
  { name: 'Tax ID', description: 'Tax identification number', status: 'missing', icon: XCircle, color: 'text-red-400' },
]

const statusBadge: Record<string, { variant: 'success' | 'warning' | 'error'; label: string }> = {
  verified: { variant: 'success', label: 'Verified' },
  pending: { variant: 'warning', label: 'Pending' },
  missing: { variant: 'error', label: 'Missing' },
}

export default function DocumentsPage() {
  const addToast = useUIStore((s) => s.addToast)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Documents</h1>
        <p className="text-sm text-muted-foreground">Upload and manage your verification documents</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Required Documents</CardTitle>
          <CardDescription>Provide these documents to upgrade your KYC tier</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {documents.map((doc) => {
              const Icon = doc.icon
              const badge = statusBadge[doc.status]
              return (
                <div key={doc.name} className="flex items-center justify-between p-3 rounded-lg bg-midnight-light">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-white font-medium">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">{doc.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    {doc.status === 'missing' && (
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => addToast({ type: 'info', title: 'Upload feature coming soon' })}>
                        <Upload className="h-3 w-3" />Upload
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
