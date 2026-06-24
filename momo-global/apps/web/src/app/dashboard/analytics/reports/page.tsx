'use client'

import { Card, CardHeader, CardTitle, CardContent, Button, Input, Label, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui'
import { Download, FileText, BarChart3, PieChart } from 'lucide-react'
import { useState } from 'react'

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Reports</h1>
        <p className="text-sm text-muted-foreground">Generate and export analytics reports</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="startDate">Start Date</Label>
              <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="endDate">End Date</Label>
              <Input id="endDate" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9" />
            </div>
            <Button className="gap-2 h-9">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="revenue">
        <TabsList>
          <TabsTrigger value="revenue"><BarChart3 className="h-4 w-4 mr-1" /> Revenue</TabsTrigger>
          <TabsTrigger value="transactions"><FileText className="h-4 w-4 mr-1" /> Transactions</TabsTrigger>
          <TabsTrigger value="fees"><PieChart className="h-4 w-4 mr-1" /> Fees</TabsTrigger>
        </TabsList>
        <TabsContent value="revenue">
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground text-sm py-16">
              <BarChart3 className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              Revenue report data will appear here
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="transactions">
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground text-sm py-16">
              <FileText className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              Transaction report data will appear here
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="fees">
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground text-sm py-16">
              <PieChart className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              Fee report data will appear here
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
