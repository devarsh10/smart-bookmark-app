-- Check if RLS policies are set up correctly
-- Run this in Supabase SQL Editor to see your current policies

SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'bookmarks';
