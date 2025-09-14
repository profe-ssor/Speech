// src/pages/AuthCallback.tsx

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import toast from 'react-hot-toast'

export default function AuthCallback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token_hash = searchParams.get('token_hash')
    const type = searchParams.get('type')

    const verifyEmail = async () => {
      if (type === 'signup' && token_hash) {
        const { error } = await supabase.auth.verifyOtp({
          type: 'signup',
          token_hash,
        })

        if (error) {
          console.error('Verification error:', error)
          toast.error('Failed to verify email')
          return navigate('/auth')
        }

        toast.success('Email verified! You can now log in.')
        navigate('/auth')
      } else {
        toast.error('Invalid verification link')
        navigate('/auth')
      }
    }

    verifyEmail().finally(() => setLoading(false))
  }, [navigate, searchParams])

  return (
    <div className="p-8 text-center">
      {loading ? (
        <p className="text-gray-500">Verifying your email...</p>
      ) : (
        <p>Email verification complete.</p>
      )}
    </div>
  )
}
