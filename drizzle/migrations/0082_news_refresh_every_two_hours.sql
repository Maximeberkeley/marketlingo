-- Industry news: refresh a few markets every two hours instead of all fifteen twice a day.
-- One run over all fifteen took longer than an edge function may run and was cut off, so stories stopped
-- updating after Nov 30. refresh-market-news now takes the 4 markets with the oldest stories per call
-- (every market about every 8 hours). The call waits up to 2 minutes for the answer.
-- Schedule only (no tables). Safe to run twice.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-market-news-morning') THEN PERFORM cron.unschedule('refresh-market-news-morning'); END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-market-news-evening') THEN PERFORM cron.unschedule('refresh-market-news-evening'); END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-market-news-rolling') THEN PERFORM cron.unschedule('refresh-market-news-rolling'); END IF;
END $$;

SELECT cron.schedule(
  'refresh-market-news-rolling',
  '7 */2 * * *',
  $$
  SELECT net.http_post(
    url := 'https://wahrcgvzarcgmktjleyr.supabase.co/functions/v1/refresh-market-news',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhaHJjZ3Z6YXJjZ21rdGpsZXlyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxNDQwMzIsImV4cCI6MjA4NzcyMDAzMn0.hsP02puQxnqJwO1bdxorU3VoBLKhv3CwS_H7o_AQNH0"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) AS request_id;
  $$
);
