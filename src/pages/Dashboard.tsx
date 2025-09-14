import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, MicOff, Save, Trash2, Volume2 } from 'lucide-react'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

export const Dashboard: React.FC = () => {
  const [title, setTitle] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [startTime, setStartTime] = useState<Date | null>(null)
  const [duration, setDuration] = useState(0)

  const {
    transcript,
    interimTranscript,
    isListening,
    startListening,
    stopListening,
    resetTranscript,
    confidence,
  } = useSpeechRecognition()

  const { user } = useAuth()

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isListening && startTime) {
      interval = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime.getTime()) / 1000))
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isListening, startTime])

  const handleStartRecording = () => {
    setStartTime(new Date())
    setDuration(0)
    startListening()
  }

  const handleStopRecording = () => {
    stopListening()
    setStartTime(null)
  }

  const handleSave = async () => {
    if (!transcript.trim()) {
      toast.error('No transcript to save')
      return
    }

    if (!title.trim()) {
      toast.error('Please enter a title')
      return
    }

    setIsSaving(true)
    try {
      const { error } = await supabase
        .from('transcriptions')
        .insert([
          {
            user_id: user!.id,
            title: title.trim(),
            transcript_text: transcript.trim(),
            duration,
            confidence,
          },
        ])

      if (error) throw error

      toast.success('Transcription saved successfully!')
      setTitle('')
      resetTranscript()
      setDuration(0)
    } catch (error: any) {
      toast.error('Failed to save transcription')
      console.error('Save error:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleClear = () => {
    resetTranscript()
    setTitle('')
    setDuration(0)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-8"
      >
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Voice Transcription
          </h1>
          <p className="text-gray-600">
            Click the microphone to start recording and see your speech converted to text in real-time
          </p>
        </div>

        {/* Recording Controls */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl p-8 border border-white/20">
          <div className="flex flex-col items-center space-y-6">
            {/* Record Button */}
            <motion.button
              onClick={isListening ? handleStopRecording : handleStartRecording}
              className={`w-24 h-24 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300 ${
                isListening
                  ? 'bg-gradient-to-br from-red-500 to-red-600 hover:from-red-600 hover:to-red-700'
                  : 'bg-gradient-to-br from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              animate={isListening ? { scale: [1, 1.1, 1] } : {}}
              transition={isListening ? { duration: 1, repeat: Infinity } : {}}
            >
              {isListening ? <MicOff className="w-10 h-10" /> : <Mic className="w-10 h-10" />}
            </motion.button>

            {/* Status */}
            <div className="text-center">
              <p className={`text-lg font-medium ${isListening ? 'text-red-600' : 'text-gray-600'}`}>
                {isListening ? 'Recording...' : 'Click to start recording'}
              </p>
              {duration > 0 && (
                <p className="text-sm text-gray-500 mt-1">
                  Duration: {formatTime(duration)}
                </p>
              )}
            </div>

            {/* Live Preview */}
            {interimTranscript && (
              <p className="text-blue-500 text-sm italic mt-2">Live Preview: {interimTranscript}</p>
            )}

            {/* Confidence Score */}
            {confidence > 0 && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Volume2 className="w-4 h-4" />
                <span>Confidence: {Math.round(confidence * 100)}%</span>
              </div>
            )}

            {/* Visualizer */}
            <AnimatePresence>
              {isListening && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center space-x-1"
                >
                  {[...Array(5)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="w-1 bg-blue-500 rounded-full"
                      animate={{ height: [8, 24, 8] }}
                      transition={{
                        duration: 0.8,
                        repeat: Infinity,
                        delay: i * 0.1,
                      }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Transcript Area */}
        {transcript && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl p-8 border border-white/20"
          >
            <div className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a title for this transcription..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Transcript */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Transcript</label>
                <div className="bg-gray-50 rounded-lg p-4 min-h-[200px] max-h-[400px] overflow-y-auto">
                  <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {transcript}
                  </p>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex flex-wrap gap-3">
                <motion.button
                  onClick={handleSave}
                  disabled={isSaving || !transcript.trim() || !title.trim()}
                  className="flex items-center space-x-2 bg-green-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-700 focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Save className="w-5 h-5" />
                  <span>{isSaving ? 'Saving...' : 'Save Transcript'}</span>
                </motion.button>

                <motion.button
                  onClick={handleClear}
                  className="flex items-center space-x-2 bg-gray-500 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-600 focus:ring-2 focus:ring-gray-500"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Clear</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
