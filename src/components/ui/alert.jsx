import React from 'react'
export function Alert({ className='', ...props }) {
  return <div className={`border rounded-xl p-4 ${className}`} {...props} />
}
export function AlertDescription({ className='', ...props }) {
  return <div className={`${className}`} {...props} />
}
