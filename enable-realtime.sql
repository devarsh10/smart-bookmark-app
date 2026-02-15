-- Enable real-time replication for the bookmarks table
-- Run this in your Supabase SQL Editor

ALTER PUBLICATION supabase_realtime ADD TABLE bookmarks;
