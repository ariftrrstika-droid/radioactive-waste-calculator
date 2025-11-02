import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'

export const Tabs = TabsPrimitive.Root
export const TabsList = ({ className='', ...props }) => (
  <TabsPrimitive.List className={`inline-grid bg-white border rounded-xl p-1 gap-1 ${className}`} {...props} />
)
export const TabsTrigger = React.forwardRef(({ className='', ...props }, ref) => (
  <TabsPrimitive.Trigger ref={ref} className={`px-3 py-2 rounded-lg data-[state=active]:bg-purple-600 data-[state=active]:text-white hover:bg-purple-50 ${className}`} {...props} />
))
TabsTrigger.displayName = 'TabsTrigger'
export const TabsContent = ({ className='', ...props }) => (
  <TabsPrimitive.Content className={`${className}`} {...props} />
)
