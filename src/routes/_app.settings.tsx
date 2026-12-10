import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/lib/auth-context";
import { deleteUser, updateUserProfile, USER_ROLES } from "@/lib/firebase";
import { useI18n, type Lang } from "@/lib/i18n";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — CompliBridge AI" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, setUser } = useAuth();
  const { lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", companyName: "", role: "" });
  const [saving, setSaving] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) setForm({ fullName: user.fullName, companyName: user.companyName, role: user.role });
  }, [user]);

  const upd = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const onSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      setUser(await updateUserProfile(user.id, form));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return;
    setDeleting(true);
    try {
      await deleteUser(user.email, deletePw);
      setUser(null);
      toast.success("Account deleted");
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete account");
    } finally {
      setDeleting(false);
      setDeletePw("");
    }
  };
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-3xl font-bold">Settings</h1>

      <Card className="p-6 bg-gradient-card">
        <div className="flex items-center gap-4 mb-6">
          <Avatar className="size-16">
            <AvatarFallback className="bg-gradient-hero text-primary-foreground text-xl">
              {user?.fullName?.split(" ").map((n) => n[0]).join("").slice(0, 2) ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-lg">{user?.fullName}</h3>
            <p className="text-sm text-muted-foreground">{user?.role} · {user?.companyName}</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><Label>Full name</Label><Input value={form.fullName} onChange={(e) => upd("fullName", e.target.value)} /></div>
          <div>
            <Label>Email</Label>
            <Input value={user?.email ?? ""} disabled />
            <p className="text-xs text-muted-foreground mt-1">Your sign-in email can't be changed.</p>
          </div>
          <div><Label>Company</Label><Input value={form.companyName} onChange={(e) => upd("companyName", e.target.value)} /></div>
          <div>
            <Label>Role</Label>
            <Select value={form.role} onValueChange={(v) => upd("role", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {USER_ROLES.map((r) => (
                  <SelectItem key={r} value={r}>{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button className="mt-4 bg-gradient-hero shadow-soft" onClick={onSave} disabled={saving || !user}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </Card>

      <Card className="p-6 bg-gradient-card">
        <h3 className="font-semibold mb-4">Preferences</h3>
        <div className="space-y-4">
          <div>
            <Label>Language</Label>
            <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            <div><div className="font-medium text-sm">Email alerts</div><div className="text-xs text-muted-foreground">Receive compliance alerts via email</div></div>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            <div><div className="font-medium text-sm">Weekly compliance digest</div><div className="text-xs text-muted-foreground">Monday morning summary</div></div>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between border-t pt-4">
            <div><div className="font-medium text-sm">SMS critical alerts</div><div className="text-xs text-muted-foreground">High-severity events only</div></div>
            <Switch />
          </div>
        </div>
      </Card>

      <Card className="p-6 border-destructive/40">
        <h3 className="font-semibold text-destructive">Delete account</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Permanently removes your account. This cannot be undone.
        </p>
        <AlertDialog onOpenChange={(open) => !open && setDeletePw("")}>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="mt-4" disabled={!user}>Delete my account</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes the account for {user?.email}. Enter your password to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input type="password" placeholder="Password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                disabled={!deletePw || deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? "Deleting…" : "Delete account"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    </div>
  );
}
