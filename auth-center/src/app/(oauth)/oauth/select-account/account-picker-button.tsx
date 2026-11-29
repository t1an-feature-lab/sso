'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'

export function AccountPickerButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus()

  return (
    <button
      type='submit'
      className='account-picker-item'
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {children}
    </button>
  )
}
