import * as React from 'react'
import * as AlertDialog from '@radix-ui/react-alert-dialog'

export const Dialog = ({ open, onOpenChange, children }) => (
  <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
    {children}
  </AlertDialog.Root>
)
export const DialogTrigger = AlertDialog.Trigger
export const DialogContent = ({ className='', children }) => (
  <AlertDialog.Portal>
    <AlertDialog.Overlay className="fixed inset-0 bg-black/40" />
    <AlertDialog.Content className={`fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md rounded-2xl bg-white p-6 shadow-lg ${className}`}>
      {children}
    </AlertDialog.Content>
  </AlertDialog.Portal>
)
export const DialogHeader = ({ className='', ...props }) => <div className={`mb-4 ${className}`} {...props} />
export const DialogTitle = ({ className='', ...props }) => <h3 className={`text-lg font-semibold ${className}`} {...props} />
export const DialogDescription = ({ className='', ...props }) => <p className={`text-sm text-gray-600 ${className}`} {...props} />
