import React from 'react'
export function Card({ className='', ...props }) {
  return <div className={`bg-white border rounded-2xl shadow-sm ${className}`} {...props} />
}
export function CardHeader({ className='', ...props }) {
  return <div className={`p-6 ${className}`} {...props} />
}
export function CardTitle({ className='', ...props }) {
  return <h3 className={`text-lg font-semibold leading-none tracking-tight ${className}`} {...props} />
}
export function CardDescription({ className='', ...props }) {
  return <p className={`text-sm text-gray-500 ${className}`} {...props} />
}
export function CardContent({ className='', ...props }) {
  return <div className={`p-6 pt-0 ${className}`} {...props} />
}
