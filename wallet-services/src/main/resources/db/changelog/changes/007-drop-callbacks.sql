-- Callbacks were replaced by in-app notifications, so their tables are no longer used.
-- Events first, because they are the ones that point at other tables.
DROP TABLE IF EXISTS callback_events;
DROP TABLE IF EXISTS callback_endpoints;