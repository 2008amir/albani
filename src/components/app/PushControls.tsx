import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { currentPushState, disablePush, enablePush, pushSupported, PUSH_MESSAGES } from "@/lib/push";

async function turnOn(userId: string) {
  const r = await enablePush(userId);
  if (r === "on") { toast.success("Notifications turned on"); return true; }
  toast.error(PUSH_MESSAGES[r]);
  return false;
}

export function NotificationToggleItem({ userId }: { userId: string }) {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void currentPushState().then(setOn); }, []);
  const change = async (next: boolean) => {
    setBusy(true);
    if (next) setOn(await turnOn(userId));
    else { await disablePush(); setOn(false); toast.success("Notifications turned off"); }
    setBusy(false);
  };
  return (
    <>
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm" onClick={(e) => e.stopPropagation()}>
        <span className="flex items-center gap-2"><BellRing className="h-4 w-4" />Notifications</span>
        <Switch checked={on} disabled={busy} onCheckedChange={change} aria-label="Notifications" />
      </div>
      <DropdownMenuSeparator />
    </>
  );
}

/** Asks once per sign-in session when the browser has not yet been asked. */
export function NotificationPrompt({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!pushSupported() || Notification.permission !== "default") return;
    if (sessionStorage.getItem("push-prompted")) return;
    setOpen(true);
  }, []);
  const close = () => { sessionStorage.setItem("push-prompted", "1"); setOpen(false); };
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Allow notifications?</AlertDialogTitle>
          <AlertDialogDescription>Get alerts for news, exams, results, school fee reminders and payment approvals — even when the site is closed. You can change this any time from your profile picture.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={close}>Not now</AlertDialogCancel>
          <AlertDialogAction onClick={() => { close(); void turnOn(userId); }}>Allow</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
