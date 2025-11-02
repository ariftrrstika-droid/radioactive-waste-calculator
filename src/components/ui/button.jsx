import React from 'react'
export function Button({ variant='default', size='md', className='', ...props }) {
  const variants = {
    default: 'bg-purple-600 text-white hover:bg-purple-700',
    outline: 'border border-gray-300 bg-white hover:bg-gray-50',
    destructive: 'bg-red-600 text-white hover:bg-red-700'
  }
  const sizes = { sm:'px-3 py-1.5 text-sm rounded-xl', md:'px-4 py-2 rounded-xl' }
  return <button className={`${variants[variant]} ${sizes[size]} ${className}`} {...props} />
}
