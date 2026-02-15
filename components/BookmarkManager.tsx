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
          event: 'INSERT',
          schema: 'public',
          table: 'bookmarks',
        },
        (payload) => {
          console.log('📡 INSERT event received:', payload)
          
          const newBookmark = payload.new as Bookmark & { user_id: string }
          if (newBookmark.user_id !== userId) {
            console.log('⏭️ Skipping INSERT - not for this user')
            return
          }
          
          console.log('➕ Adding bookmark to state:', newBookmark)
          setBookmarks((current) => {
            const exists = current.some(b => b.id === newBookmark.id)
            if (exists) {
              console.log('⏭️ Bookmark already in state, skipping')
              return current
            }
            return [newBookmark, ...current]
          })
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'bookmarks',
        },
        (payload) => {
          console.log('📡 DELETE event received:', payload)
          
          const oldBookmark = payload.old as Bookmark & { user_id: string }
          if (oldBookmark.user_id !== userId) {
            console.log('⏭️ Skipping DELETE - not for this user')
            return
          }
          
          console.log('🗑️ Removing bookmark from state:', oldBookmark.id)
          setBookmarks((current) =>
            current.filter((bookmark) => bookmark.id !== oldBookmark.id)
          )
        }
      )
      .subscribe((status, err) => {
        console.log('📡 Subscription status:', status)
        if (err) console.error('❌ Subscription error:', err)
      })

    return () => {
      console.log('🔌 Unsubscribing from real-time')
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
