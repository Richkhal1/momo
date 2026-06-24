'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button, Input, Label, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui'
import { useUIStore } from '@/stores'
import { apiKeySchema } from '@/lib/validations'
import { Key, Plus } from 'lucide-react'
import type { z } from 'zod'

type ApiKeyFormData = z.infer<typeof apiKeySchema>

export default function ApiKeysPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [open, setOpen] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ApiKeyFormData>({
    resolver: zodResolver(apiKeySchema),
  })

  const onSubmit = () => {
    addToast({ type: 'success', title: 'API key created successfully' })
    reset()
    setOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">API Keys</h1>
          <p className="text-sm text-muted-foreground">Manage API keys for programmatic access</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" />Create API Key</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create API Key</DialogTitle>
              <DialogDescription>Give your key a descriptive name</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Key Name</Label>
                <Input id="name" placeholder="e.g. Production" {...register('name')} />
                {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
              </div>
              <Button type="submit" className="w-full">Generate Key</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="text-center py-16">
          <Key className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-medium text-white mb-1">No API keys yet</h3>
          <p className="text-sm text-muted-foreground mb-6">Create your first API key to integrate with the MoMo API</p>
          <Button onClick={() => setOpen(true)}>Create Your First Key</Button>
        </CardContent>
      </Card>
    </div>
  )
}
