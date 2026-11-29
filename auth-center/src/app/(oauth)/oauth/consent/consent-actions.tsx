'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Button } from '@astryxdesign/core/Button'

export function ConsentActions() {
  const { pending } = useFormStatus()
  const [submittedDecision, setSubmittedDecision] = useState<'allow' | 'deny' | null>(null)

  return (
    <div className='consent-actions'>
      <Button
        type='submit'
        name='decision'
        value='deny'
        label='拒绝'
        variant='ghost'
        size='lg'
        className='consent-deny-button'
        isDisabled={pending}
        isLoading={pending && submittedDecision === 'deny'}
        onClick={() => setSubmittedDecision('deny')}
      />
      <Button
        type='submit'
        name='decision'
        value='allow'
        label='同意并继续'
        variant='primary'
        size='lg'
        className='consent-allow-button'
        isDisabled={pending}
        isLoading={pending && submittedDecision === 'allow'}
        onClick={() => setSubmittedDecision('allow')}
      />
    </div>
  )
}
