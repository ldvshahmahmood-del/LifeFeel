-- Default reward catalogue (teachers add their own; created_by null = system).
insert into public.rewards (id, title, description, icon, condition_type, condition_value) values
  ('r-star-bronze', 'Bronze Star', 'Earn your first 20 points.', '🥉', 'points', 20),
  ('r-star-silver', 'Silver Star', 'Earn 60 points.', '🥈', 'points', 60),
  ('r-star-gold',   'Gold Star',   'Earn 120 points.', '🥇', 'points', 120),
  ('r-explorer',    'Feelings Explorer', 'Finish 3 activities.', '🧭', 'activities-completed', 3);
