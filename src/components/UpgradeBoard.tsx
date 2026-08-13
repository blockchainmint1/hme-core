import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const STATUSES = [
  { key: "todo", label: "Queued" },
  { key: "in_progress", label: "In progress" },
  { key: "blocked", label: "Blocked" },
  { key: "done", label: "Done" },
] as const;

export const AREAS = ["research", "build", "test", "deploy", "docs"] as const;

type Task = {
  id: string;
  title: string;
  detail: string | null;
  area: string;
  status: string;
  priority: number;
  position: number;
};

const areaTone: Record<string, string> = {
  research: "text-info border-info/40",
  build: "text-primary border-primary/40",
  test: "text-brass border-brass/40",
  deploy: "text-destructive border-destructive/40",
  docs: "text-muted-foreground border-border",
};

async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await supabase
    .from("upgrade_tasks")
    .select("id,title,detail,area,status,priority,position")
    .order("position", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export function UpgradeBoard() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [area, setArea] = useState<string>("research");

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["upgrade_tasks"],
    queryFn: fetchTasks,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["upgrade_tasks"] });

  const addTask = useMutation({
    mutationFn: async () => {
      const position = (tasks[tasks.length - 1]?.position ?? 0) + 1;
      const { error } = await supabase
        .from("upgrade_tasks")
        .insert({ title, detail: detail || null, area, position });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setDetail("");
      setOpen(false);
      invalidate();
      toast.success("Task added");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("upgrade_tasks").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  const removeTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("upgrade_tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Task removed");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const done = tasks.filter((t) => t.status === "done").length;

  return (
    <section id="board" className="mt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-mono-label text-muted-foreground">Upgrade board</p>
          <h2 className="mt-2 text-2xl font-semibold">Path to bulk token transfers</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {done} of {tasks.length} steps complete
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Add task</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New task</DialogTitle>
              <DialogDescription>
                Anything the upgrade needs — a question to answer, a build to run, a check to
                pass.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="task-title">Title</Label>
                <Input
                  id="task-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Diff chain params against upstream"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-detail">Details</Label>
                <Textarea
                  id="task-detail"
                  rows={4}
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Commands, links, acceptance criteria…"
                />
              </div>
              <div className="space-y-2">
                <Label>Area</Label>
                <Select value={area} onValueChange={setArea}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AREAS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => addTask.mutate()}
                disabled={!title.trim() || addTask.isPending}
              >
                Add task
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading board…</p>
      ) : (
        <div className="mt-8 grid gap-5 lg:grid-cols-4">
          {STATUSES.map((col) => {
            const items = tasks.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-mono-label text-foreground">{col.label}</span>
                  <span className="text-mono-label text-muted-foreground">{items.length}</span>
                </div>
                <div className="h-px w-full bg-border" />

                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground/60">Nothing here.</p>
                ) : null}

                {items.map((task) => (
                  <article key={task.id} className="panel p-4">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-mono-label ${
                        areaTone[task.area] ?? areaTone['docs']
                      }`}
                    >
                      {task.area}
                    </span>
                    <h3 className="mt-3 text-sm font-semibold leading-snug text-foreground">
                      {task.title}
                    </h3>
                    {task.detail ? (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {task.detail}
                      </p>
                    ) : null}

                    <div className="mt-4 flex items-center gap-2">
                      <Select
                        value={task.status}
                        onValueChange={(status) => setStatus.mutate({ id: task.id, status })}
                      >
                        <SelectTrigger className="h-8 flex-1 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s.key} value={s.key}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => removeTask.mutate(task.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
