import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { resetNotifiedFor } from "@/hooks/use-task-reminders";
import { scheduleNativeReminder, cancelNativeReminder } from "@/lib/reminders";

type Task = { id: string; title: string; description: string | null; due_date: string | null };

/** Format a Date → 'YYYY-MM-DDTHH:mm' for <input type="datetime-local"> (local TZ). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TaskEditDialog({
  task, open, onOpenChange, onSaved,
}: {
  task: Task | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? "");
    setDue(toLocalInput(task.due_date));
  }, [task]);

  if (!task) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Title is required");
    setBusy(true);
    try {
      // datetime-local has no timezone — interpret as local time, store as ISO UTC.
      const due_date = due ? new Date(due).toISOString() : null;
      const { error } = await supabase
        .from("tasks")
        .update({ title: title.trim(), description: description.trim() || null, due_date })
        .eq("id", task.id);
      if (error) throw error;

      // Reset reminder state so the new schedule re-fires.
      resetNotifiedFor(task.id);
      if (due_date) await scheduleNativeReminder({ id: task.id, title: title.trim(), due_date });
      else await cancelNativeReminder(task.id);

      toast.success("Task updated");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Edit task</DialogTitle></DialogHeader>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Notes</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[80px]" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Reminder date &amp; time</label>
            <Input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
            {due && <p className="mt-1 text-xs text-muted-foreground">Fires at {new Date(due).toLocaleString()}</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
