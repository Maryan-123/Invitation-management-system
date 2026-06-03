-- Create event staff assignments table
CREATE TABLE IF NOT EXISTS public.event_staff_assignments (
  id         UUID DEFAULT gen_random_uuid() NOT NULL PRIMARY KEY,
  event_id   UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_staff_event_assignment UNIQUE (user_id, event_id)
);

-- Create index for faster lookups during access verification
CREATE INDEX IF NOT EXISTS idx_event_staff_assignments_user_event ON public.event_staff_assignments(user_id, event_id);
