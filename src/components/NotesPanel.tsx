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

type Note = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  updated_at: string;
};

async function fetchNotes(): Promise<Note[]> {
  const { data, error } = await supabase
    .from("build_notes")
    .select("id,title,body,link,updated_at")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export function NotesPanel() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");

  const { data: notes = [] } = useQuery({ queryKey: ["build_notes"], queryFn: fetchNotes });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["build_notes"] });

  const addNote = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("build_notes")
        .insert({ title, body, link: link || null });
      if (error) throw error;
    },
    onSuccess: () => {
      setTitle("");
      setBody("");
      setLink("");
      setOpen(false);
      invalidate();
      toast.success("Note saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("build_notes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section id="notes" className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-mono-label text-muted-foreground">Working notes</p>
          <h2 className="mt-2 text-2xl font-semibold">Findings, links and gotchas</h2>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">Add note</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New note</DialogTitle>
              <DialogDescription>
                Anything worth remembering next time someone builds the node.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="note-title">Title</Label>
                <Input
                  id="note-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="note-body">Note</Label>
                <Textarea
                  id="note-body"
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="note-link">Link (optional)</Label>
                <Input
                  id="note-link"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => addNote.mutate()}
                disabled={!title.trim() || addNote.isPending}
              >
                Save note
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {notes.map((note) => (
          <article key={note.id} className="panel p-5">
            <h3 className="text-base font-semibold text-foreground">{note.title}</h3>
            {note.body ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{note.body}</p>
            ) : null}
            <div className="mt-4 flex items-center justify-between gap-3">
              {note.link ? (
                <a
                  href={note.link}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-mono-label text-brass hover:text-primary"
                >
                  {note.link.replace(/^https?:\/\//, "")}
                </a>
              ) : (
                <span />
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => removeNote.mutate(note.id)}
              >
                Delete
              </Button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
