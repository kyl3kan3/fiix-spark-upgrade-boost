import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Loader2, Mail, Bell, Send } from "lucide-react";
import { toast } from "sonner";
import { getCurrentUser } from "@/services/supabaseHelpers";
import {
  NotificationPreference,
  getNotificationPreferencesByUserId,
  upsertNotificationPreferences,
  sendTestEmail as sendTestEmailRequest,
} from "@/services/notifications";

const NotificationPreferencesPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [defaultEmail, setDefaultEmail] = useState<string>("");
  const [inApp, setInApp] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);

  useEffect(() => {
    (async () => {
      const user = await getCurrentUser();
      if (!user) { navigate("/auth"); return; }
      setUserId(user.id);
      setDefaultEmail(user.email || "");

      let pref: NotificationPreference | null = null;
      try {
        pref = await getNotificationPreferencesByUserId(user.id);
      } catch {
        // Fall back to defaults when preferences can't be read.
      }

      if (pref) {
        setEmailEnabled(pref.email_enabled);
        setInApp(pref.push_enabled || true); // reuse push_enabled as in-app proxy
      }
      setLoading(false);
    })();
  }, [navigate]);

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    const payload = {
      user_id: userId,
      email_enabled: emailEnabled,
      push_enabled: inApp,
      updated_at: new Date().toISOString(),
    };
    try {
      await upsertNotificationPreferences(payload);
    } catch (error) {
      setSaving(false);
      toast.error("Failed to save: " + (error as Error).message);
      return;
    }
    setSaving(false);
    toast.success("Notification preferences saved");
  };

  const sendTestEmail = async () => {
    setSendingTest(true);
    try {
      toast.success(`Test email sent to ${await sendTestEmailRequest()}`);
    } catch (e) {
      toast.error("Failed to send test email: " + ((e as Error)?.message || "Unknown error"));
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <DashboardLayout>
      <Helmet><title>Notification Preferences | MaintenEase</title></Helmet>
      <div className="mx-auto w-full max-w-[1400px] px-4 md:px-6 lg:px-8 py-6"><div className="max-w-2xl space-y-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="-ml-2">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Dashboard
        </Button>
        <div>
          <h1 className="font-display text-2xl md:text-[28px] font-bold leading-tight text-foreground">Notification Preferences</h1>
          <p className="mt-1 text-sm text-muted-foreground max-w-2xl">Choose how you want to be notified.</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Channels</CardTitle>
                <CardDescription>Pick which channels deliver your notifications.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between gap-3 p-3 border rounded-md">
                  <div className="flex min-w-0 items-start gap-3">
                    <Bell className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 break-words">
                      <p className="font-medium">In-app notifications</p>
                      <p className="text-sm text-muted-foreground">Show notifications in the bell menu</p>
                    </div>
                  </div>
                  <Switch checked={inApp} onCheckedChange={setInApp} />
                </div>
                <div className="flex items-center justify-between gap-3 p-3 border rounded-md">
                  <div className="flex min-w-0 items-start gap-3">
                    <Mail className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 break-words">
                      <p className="font-medium">Email notifications</p>
                      <p className="text-sm text-muted-foreground">One summary each morning when something needs you. Urgent requests and temperature alerts arrive right away.{defaultEmail && ` Sent to ${defaultEmail}.`}</p>
                    </div>
                  </div>
                  <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => navigate("/notifications/email-log")}>
                View email log
              </Button>
              <Button variant="outline" onClick={sendTestEmail} disabled={sendingTest || !emailEnabled}>
                {sendingTest ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Send className="h-4 w-4 mr-1" />}
                Send test email
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                Save preferences
              </Button>
            </div>
          </>
        )}
      </div></div>
    </DashboardLayout>
  );
};

export default NotificationPreferencesPage;
