import * as React from 'react'
import * as SelectPrimitive from '@radix-ui/react-select'

export const Select = SelectPrimitive.Root
export const SelectTrigger = React.forwardRef(({ className='', children, ...props }, ref) => (
  <SelectPrimitive.Trigger ref={ref} className={`inline-flex items-center justify-between rounded-xl border px-3 py-2 w-full bg-white ${className}`} {...props}>
    {children}
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = 'SelectTrigger'

export const SelectValue = SelectPrimitive.Value

export const SelectContent = React.forwardRef(({ className='', children, ...props }, ref) => (
  <SelectPrimitive.Content ref={ref} className={`z-50 overflow-hidden rounded-xl border bg-white shadow-md ${className}`} {...props}>
    <SelectPrimitive.Viewport className="p-1">
      {children}
    </SelectPrimitive.Viewport>
  </SelectPrimitive.Content>
))
SelectContent.displayName = 'SelectContent'

export const SelectItem = React.forwardRef(({ className='', children, ...props }, ref) => (
  <SelectPrimitive.Item ref={ref} className={`relative flex select-none items-center rounded-md px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer ${className}`} {...props}>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = 'SelectItem'
