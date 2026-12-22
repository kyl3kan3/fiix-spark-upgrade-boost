
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// Function to send an in-app notification
export const sendInAppNotification = async (
 title: string,
 body: string,
 userId: string,
 referenceId?: string
): Promise<void> => {
 const { error } = await supabase
 .from('notifications')
 .insert({
 user_id: userId,
 title,
 body,
 type: 'in_app',
 reference_id: referenceId
 });
 
 if (error) throw error;
};

/** Runs a test-message function and returns where it was sent, or throws the reason it was not. */
const sendTest = async (functionName: "send-email" | "send-sms"): Promise<string> => {
  const { data, error } = await supabase.functions.invoke<{ to?: string }>(functionName, {
    body: { notificationType: "test" },
  });
  if (error) {
    // The function explains a refusal (such as a daily limit) in the response body.
    const reason = error instanceof FunctionsHttpError
      ? await error.context.json().catch(() => null)
      : null;
    throw new Error(reason?.error || error.message);
  }
  return data?.to ?? "your account";
};

/** Sends a test email to the signed-in user's confirmed address. */
export const sendTestEmail = () => sendTest("send-email");

/** Sends a test text to the phone number on the signed-in user's profile. */
export const sendTestSms = () => sendTest("send-sms");

// Function to send a push notification
export const sendPushNotification = async (
 token: string,
 title: string,
 body: string,
 userId: string,
 referenceId?: string
): Promise<void> => {
 const { error } = await supabase.functions.invoke("send-push", {
 body: {
 token,
 title,
 body,
 userId,
 notificationType: 'push',
 referenceId
 }
 });
 
 if (error) throw error;

 // Also store in notifications table
 await supabase
 .from('notifications')
 .insert({
 user_id: userId,
 title,
 body,
 type: 'push',
 reference_id: referenceId
 });
};
