ALTER TABLE public.upgrade_tasks ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.build_notes ALTER COLUMN created_by SET DEFAULT auth.uid();