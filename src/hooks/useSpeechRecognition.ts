import { useState, useRef, useCallback } from 'react'
import toast from 'react-hot-toast'

interface SpeechRecognitionHook {
  transcript: string
  interimTranscript: string
  isListening: boolean
  startListening: () => void
  stopListening: () => void
  resetTranscript: () => void
  isSupported: boolean
  confidence: number
}

export const useSpeechRecognition = (): SpeechRecognitionHook => {
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [confidence, setConfidence] = useState(0)
  const recognitionRef = useRef<SpeechRecognition | null>(null)

  const isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window

  const playClickSound = () => {
    const sound = new Audio('/start.wav') // ✅ Your sound file in public/
    sound.play().catch(err => console.error('Error playing sound:', err))
  }

  const startListening = useCallback(() => {
    if (!isSupported) {
      toast.error('Speech recognition is not supported in this browser')
      return
    }

    playClickSound() // ✅ Play sound when starting

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    recognitionRef.current = new SpeechRecognition()

    const recognition = recognitionRef.current
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'en-US'

    recognition.onstart = () => {
      setIsListening(true)
      toast.success('Started listening...')
    }

    recognition.onresult = (event) => {
      let finalText = ''
      let interimText = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0].transcript
        if (result.isFinal) {
          finalText += text
          setConfidence(result[0].confidence)
        } else {
          interimText += text
        }
      }

      if (finalText) {
        setTranscript((prev) => prev + finalText)
      }
      setInterimTranscript(interimText)
    }

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error)
      toast.error(`Speech recognition error: ${event.error}`)
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.start()
  }, [isSupported])

  const stopListening = useCallback(() => {
    playClickSound() // ✅ Same sound when stopping

    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      toast.success('Stopped listening')
    }
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
    setInterimTranscript('')
    setConfidence(0)
  }, [])

  return {
    transcript,
    interimTranscript,
    isListening,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
    confidence,
  }
}

// Extend the Window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}
