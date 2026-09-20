DROP POLICY IF EXISTS "Signed-in users can delete tasks" ON public.upgrade_tasks;
DROP POLICY IF EXISTS "Signed-in users can update tasks" ON public.upgrade_tasks;
DROP POLICY IF EXISTS "Signed-in users can create tasks" ON public.upgrade_tasks;

CREATE POLICY "Signed-in users can create their own tasks"
ON public.upgrade_tasks FOR INSERT TO authenticated
WITH CHECK (created_by IS NULL OR created_by = auth.uid());

CREATE POLICY "Signed-in users can update their own tasks"
ON public.upgrade_tasks FOR UPDATE TO authenticated
USING (created_by IS NULL OR created_by = auth.uid())
WITH CHECK (created_by IS NULL OR created_by = auth.uid());

CREATE POLICY "Signed-in users can delete their own tasks"
ON public.upgrade_tasks FOR DELETE TO authenticated
USING (created_by IS NULL OR created_by = auth.uid());

DROP POLICY IF EXISTS "Signed-in users can delete notes" ON public.build_notes;
DROP POLICY IF EXISTS "Signed-in users can update notes" ON public.build_notes;
DROP POLICY IF EXISTS "Signed-in users can create notes" ON public.build_notes;

CREATE POLICY "Signed-in users can create their own notes"
ON public.build_notes FOR INSERT TO authenticated
WITH CHECK (created_by IS NULL OR created_by = auth.uid());

CREATE POLICY "Signed-in users can update their own notes"
ON public.build_notes FOR UPDATE TO authenticated
USING (created_by IS NULL OR created_by = auth.uid())
WITH CHECK (created_by IS NULL OR created_by = auth.uid());

CREATE POLICY "Signed-in users can delete their own notes"
ON public.build_notes FOR DELETE TO authenticated
USING (created_by IS NULL OR created_by = auth.uid());