'use client'

import { useEffect, useState } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import { Video, Upload, Plus, Download, Play, Clock, CheckCircle, X } from 'lucide-react'

interface Clip {
  id: string
  title: string
  duration: number
  status: 'processing' | 'completed' | 'failed'
  thumbnail: string
  download_url?: string
  created_at: string
}

export default function DashboardPage() {
  const [user, setUser] = useState(null)
  const [clips, setClips] = useState<Clip[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file')
  
  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth')
        return
      }
      setUser(user)
      setLoading(false)
      fetchClips()
    }
    getUser()
  }, [router, supabase])

  const fetchClips = async () => {
    // Mock data for now
    setClips([
      {
        id: '1',
        title: 'Marketing Tips Video Clip 1',
        duration: 45,
        status: 'completed',
        thumbnail: '/api/placeholder/thumbnail1.jpg',
        download_url: '/api/download/clip1.mp4',
        created_at: new Date().toISOString()
      },
      {
        id: '2', 
        title: 'Interview Highlights Clip 2',
        duration: 62,
        status: 'processing',
        thumbnail: '/api/placeholder/thumbnail2.jpg',
        created_at: new Date().toISOString()
      }
    ])
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleFileUpload = async () => {
    if (!file && !videoUrl) return
    
    setUploading(true)
    setUploadProgress(0)
    
    try {
      const formData = new FormData()
      if (uploadMode === 'file' && file) {
        formData.append('video', file)
      } else if (uploadMode === 'url' && videoUrl) {
        formData.append('url', videoUrl)
      }

      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90))
      }, 500)

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (response.ok) {
        const result = await response.json()
        
        // Start processing
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/process`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ uploadId: result.uploadId })
        })
        
        // Refresh clips
        fetchClips()
        setFile(null)
        setVideoUrl('')
      } else {
        throw new Error('Upload failed')
      }
    } catch (error) {
      console.error('Upload error:', error)
      alert('Upload failed. Please try again.')
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Video className="h-8 w-8 text-primary-600 mr-2" />
              <span className="text-xl font-bold text-gray-900">Free OpusClip</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Welcome, {user?.user_metadata?.full_name || user?.email}
              </span>
              <button
                onClick={handleSignOut}
                className="btn btn-secondary text-sm"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Section */}
        <div className="card p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Create New Clips</h2>
          
          <div className="mb-4">
            <div className="flex space-x-4 mb-4">
              <button
                onClick={() => setUploadMode('file')}
                className={`btn ${uploadMode === 'file' ? 'btn-primary' : 'btn-secondary'}`}
              >
                Upload File
              </button>
              <button
                onClick={() => setUploadMode('url')}
                className={`btn ${uploadMode === 'url' ? 'btn-primary' : 'btn-secondary'}`}
              >
                From URL
              </button>
            </div>

            {uploadMode === 'file' ? (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-400 transition-colors">
                <input
                  type="file"
                  accept="video/mp4,video/mov"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="video-upload"
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-lg font-medium text-gray-700 mb-2">
                    {file ? file.name : 'Drop your video here or click to upload'}
                  </p>
                  <p className="text-sm text-gray-500">MP4, MOV up to 500MB</p>
                </label>
              </div>
            ) : (
              <div>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Paste YouTube or Vimeo URL here..."
                  className="input mb-4"
                />
                <p className="text-sm text-gray-500">
                  Supports YouTube, Vimeo, and other video platforms
                </p>
              </div>
            )}

            {uploading && (
              <div className="mt-4">
                <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-primary-600 h-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-sm text-gray-600 mt-2">Uploading... {uploadProgress}%</p>
              </div>
            )}

            <button
              onClick={handleFileUpload}
              disabled={(!file && !videoUrl) || uploading}
              className="btn btn-primary mt-4 disabled:opacity-50"
            >
              {uploading ? 'Processing...' : 'Create Clips'}
            </button>
          </div>
        </div>

        {/* Clips Grid */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Your Clips</h2>
          
          {clips.length === 0 ? (
            <div className="card p-12 text-center">
              <Video className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No clips yet</h3>
              <p className="text-gray-600">Upload your first video to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {clips.map((clip) => (
                <div key={clip.id} className="card overflow-hidden">
                  <div className="aspect-video bg-gray-900 flex items-center justify-center relative">
                    <Video className="h-12 w-12 text-gray-400" />
                    <div className="absolute top-2 right-2">
                      {clip.status === 'completed' && (
                        <CheckCircle className="h-6 w-6 text-green-500" />
                      )}
                      {clip.status === 'processing' && (
                        <Clock className="h-6 w-6 text-yellow-500" />
                      )}
                      {clip.status === 'failed' && (
                        <X className="h-6 w-6 text-red-500" />
                      )}
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <h3 className="font-medium text-gray-900 mb-2 truncate">
                      {clip.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-3">
                      {clip.duration}s • {clip.status}
                    </p>
                    
                    <div className="flex space-x-2">
                      {clip.status === 'completed' && (
                        <>
                          <button className="btn btn-secondary flex-1 flex items-center justify-center">
                            <Play className="h-4 w-4 mr-1" />
                            Preview
                          </button>
                          <button className="btn btn-primary flex-1 flex items-center justify-center">
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </button>
                        </>
                      )}
                      {clip.status === 'processing' && (
                        <button disabled className="btn btn-secondary flex-1 opacity-50">
                          Processing...
                        </button>
                      )}
                      {clip.status === 'failed' && (
                        <button className="btn btn-secondary flex-1">
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}