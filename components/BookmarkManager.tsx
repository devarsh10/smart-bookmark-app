'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AddBookmarkForm } from './AddBookmarkForm'
import { BookmarkList } from './BookmarkList'

export interface Bookmark {
  id: string
  url: string
  title: string
  created_at: string
}

export function BookmarkManager({ userId }: { userId: string }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    console.log('🔧 Setting up real-time subscription for userId:', userId)
    
    // Fetch initial bookmarks
    fetchBookmarks()

    // Subscribe to real-time changes
    const channel = supabase
      .channel('bookmarks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookmarks',
        },
        (payload) => {
          console.log('📡 Real-time event received:', payload.eventType, payload)
          console.log('🔍 Payload user_id:', payload.new?.user_id || payload.old?.user_id)
          console.log('🔍 Current userId:', userId)
          
          // Filter by user_id in the callback since filter might not work with RLS
          const payloadUserId = payload.new?.user_id || payload.old?.user_id
          if (payloadUserId !== userId) {
            console.log('⏭️ Skipping - not for this user')
            return
          }
          
          if (payload.eventType === 'INSERT') {
            console.log('➕ Adding bookmark to state:', payload.new)
            setBookmarks((current) => {
              // Avoid duplicates - check if bookmark already exists
              const exists = current.some(b => b.id === (payload.new as Bookmark).id)
              if (exists) {
                console.log('⏭️ Bookmark already in state, skipping')
                return current
              }
              return [payload.new as Bookmark, ...current]
            })
          } else if (payload.eventType === 'DELETE') {
            console.log('🗑️ Removing bookmark from state:', payload.old.id)
            setBookmarks((current) =>
              current.filter((bookmark) => bookmark.id !== payload.old.id)
            )
          }
        }
      )
      .subscribe((status, err) => {
        console.log('📡 Subscription status:', status)
        if (err) console.error('❌ Subscription error:', err)
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])

  const fetchBookmarks = async () => {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching bookmarks:', error)
    } else {
      setBookmarks(data || [])
    }
    setLoading(false)
  }

  const handleAddBookmark = async (url: string, title: string) => {
    console.log('➕ Adding bookmark...', { url, title, userId })
    const { data, error } = await supabase
      .from('bookmarks')
      .insert([{ url, title, user_id: userId }])
      .select()

    if (error) {
      console.error('❌ Error adding bookmark:', error)
      alert('Failed to add bookmark')
    } else {
      console.log('✅ Bookmark added:', data)
      // Optimistically add to state if real-time doesn't work
      if (data && data.length > 0) {
        setBookmarks((current) => [data[0] as Bookmark, ...current])
      }
    }
  }

  const handleDeleteBookmark = async (id: string) => {
    // Optimistically remove from state
    setBookmarks((current) => current.filter((bookmark) => bookmark.id !== id))
    
    const { error } = await supabase.from('bookmarks').delete().eq('id', id)

    if (error) {
      console.error('Error deleting bookmark:', error)
      alert('Failed to delete bookmark')
      // Refetch on error to restore state
      fetchBookmarks()
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <AddBookmarkForm onAdd={handleAddBookmark} />
      <BookmarkList bookmarks={bookmarks} onDelete={handleDeleteBookmark} />
    </div>
  )
}
