# Real-time Debugging Checklist

## Current Status
- ✅ Subscription connects (SUBSCRIBED)
- ✅ Bookmark adds to database
- ❌ Real-time event NOT received

## Things to Check in Supabase Dashboard

### 1. Replication Enabled
- Go to: **Database → Replication**
- Find: `bookmarks` table
- Status should be: **✅ Enabled** (toggle ON)

### 2. Run RLS Policies
- Go to: **SQL Editor**
- Run the SQL from `fix-rls-policies.sql`
- You should see: "Success. No rows returned"

### 3. Check Real-time Settings (IMPORTANT!)
- Go to: **Project Settings → API**
- Scroll to: **Real-time**
- Check if: **Realtime is enabled** ✅
- Check: **Realtime authorization** - should allow authenticated users

### 4. Check Table Policies
- Go to: **Authentication → Policies**
- Click on: `bookmarks` table
- You should see 4 policies:
  - Users can view their own bookmarks (SELECT)
  - Users can insert their own bookmarks (INSERT)
  - Users can delete their own bookmarks (DELETE)
  - Users can update their own bookmarks (UPDATE)

## Test Real-time

Open two browser tabs side by side to http://localhost:3000:
- Tab 1: Add a bookmark
- Tab 2: Should see it appear immediately
- Tab 1: Delete a bookmark
- Tab 2: Should see it disappear immediately

## Current Workaround

The app now uses **optimistic updates**, so it works instantly even without real-time:
- Add bookmark → appears immediately ✅
- Delete bookmark → disappears immediately ✅

Real-time is a bonus for multi-tab sync.
