import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, FileText, Search, Calendar, Clock, Trash2, Eye, UserCheck, UserX } from 'lucide-react'
import { format } from 'date-fns'

import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

interface User {
  id: string
  email: string
  full_name: string
  role: string
  created_at: string
}

interface Transcription {
  id: string
  title: string
  transcript_text: string
  duration: number
  confidence: number
  created_at: string
  profiles: {
    full_name: string
    email: string
  }
}

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'transcriptions'>('users')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTranscription, setSelectedTranscription] = useState<Transcription | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [usersResponse, transcriptionsResponse] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('transcriptions')
          .select(`
            *,
            profiles:user_id (
              full_name,
              email
            )
          `)
          .order('created_at', { ascending: false })
      ])

      if (usersResponse.error) throw usersResponse.error
      if (transcriptionsResponse.error) throw transcriptionsResponse.error

      setUsers(usersResponse.data || [])
      setTranscriptions(transcriptionsResponse.data || [])
    } catch (error: any) {
      toast.error('Failed to fetch data')
      console.error('Fetch error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleUserRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId)

      if (error) throw error

      setUsers(prev => prev.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ))
      
      toast.success(`User role updated to ${newRole}`)
    } catch (error: any) {
      toast.error('Failed to update user role')
      console.error('Update error:', error)
    }
  }

  const handleDeleteTranscription = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transcription?')) return

    try {
      const { error } = await supabase
        .from('transcriptions')
        .delete()
        .eq('id', id)

      if (error) throw error

      setTranscriptions(prev => prev.filter(t => t.id !== id))
      toast.success('Transcription deleted successfully')
    } catch (error: any) {
      toast.error('Failed to delete transcription')
      console.error('Delete error:', error)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const filteredUsers = users.filter(
    user => user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             user.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredTranscriptions = transcriptions.filter(
    t => t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
         t.transcript_text.toLowerCase().includes(searchTerm.toLowerCase()) ||
         t.profiles.full_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <motion.div
            className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          />
        </div>
      </div>
    )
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
            Admin Dashboard
          </h1>
          <p className="text-gray-600">
            Manage users and transcriptions across the platform
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100">Total Users</p>
                <p className="text-3xl font-bold">{users.length}</p>
              </div>
              <Users className="w-12 h-12 text-blue-200" />
            </div>
          </motion.div>
          
          <motion.div
            className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100">Total Transcriptions</p>
                <p className="text-3xl font-bold">{transcriptions.length}</p>
              </div>
              <FileText className="w-12 h-12 text-green-200" />
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl border border-white/20">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'users'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Users</span>
            </button>
            <button
              onClick={() => setActiveTab('transcriptions')}
              className={`flex items-center space-x-2 px-6 py-4 font-medium transition-colors ${
                activeTab === 'transcriptions'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <FileText className="w-5 h-5" />
              <span>Transcriptions</span>
            </button>
          </div>

          <div className="p-6">
            {/* Search */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Search ${activeTab}...`}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div>

            {/* Content */}
            <AnimatePresence mode="wait">
              {activeTab === 'users' ? (
                <motion.div
                  key="users"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  {filteredUsers.map((user) => (
                    <div
                      key={user.id}
                      className="bg-gray-50 rounded-lg p-4 flex items-center justify-between"
                    >
                      <div>
                        <h3 className="font-medium text-gray-900">{user.full_name}</h3>
                        <p className="text-sm text-gray-600">{user.email}</p>
                        <p className="text-xs text-gray-500">
                          Joined {format(new Date(user.created_at), 'PP')}
                        </p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          user.role === 'admin'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {user.role}
                        </span>
                        <motion.button
                          onClick={() => handleToggleUserRole(user.id, user.role)}
                          className={`p-2 rounded-lg transition-colors ${
                            user.role === 'admin'
                              ? 'text-blue-600 hover:bg-blue-50'
                              : 'text-orange-600 hover:bg-orange-50'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {user.role === 'admin' ? <UserX className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}
                        </motion.button>
                      </div>
                    </div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="transcriptions"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  {filteredTranscriptions.map((transcription) => (
                    <div
                      key={transcription.id}
                      className="bg-gray-50 rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 mb-1">
                            {transcription.title}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2">
                            By {transcription.profiles.full_name} ({transcription.profiles.email})
                          </p>
                          <p className="text-gray-600 mb-3 line-clamp-2">
                            {transcription.transcript_text.substring(0, 150)}...
                          </p>
                          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <span>{format(new Date(transcription.created_at), 'PP')}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{formatTime(transcription.duration)}</span>
                            </div>
                            <span>Confidence: {Math.round(transcription.confidence * 100)}%</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <motion.button
                            onClick={() => setSelectedTranscription(transcription)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <Eye className="w-4 h-4" />
                          </motion.button>
                          <motion.button
                            onClick={() => handleDeleteTranscription(transcription.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Modal */}
        <AnimatePresence>
          {selectedTranscription && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={() => setSelectedTranscription(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {selectedTranscription.title}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    By {selectedTranscription.profiles.full_name}
                  </p>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                    <span>{format(new Date(selectedTranscription.created_at), 'PPpp')}</span>
                    <span>{formatTime(selectedTranscription.duration)}</span>
                    <span>Confidence: {Math.round(selectedTranscription.confidence * 100)}%</span>
                  </div>
                </div>
                <div className="p-6 overflow-y-auto max-h-[60vh]">
                  <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {selectedTranscription.transcript_text}
                  </p>
                </div>
                <div className="p-6 border-t border-gray-200 flex justify-end">
                  <button
                    onClick={() => setSelectedTranscription(null)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}