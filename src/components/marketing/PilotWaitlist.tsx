import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitPilotLead } from "@/services/marketingLeadService";

const pilotLeadSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().email("Enter a valid work email.").max(255),
  company: z.string().trim().max(160),
});

type FieldErrors = Partial<Record<keyof z.infer<typeof pilotLeadSchema>, string[]>>;

export default function PilotWaitlist() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "sent") return;
    const form = new FormData(event.currentTarget);
    const result = pilotLeadSchema.safeParse({
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      company: String(form.get("company") ?? ""),
    });
    if (!result.success) {
      setFieldErrors(result.error.flatten().fieldErrors);
      setStatus("idle");
      return;
    }

    setFieldErrors({});
    setStatus("sending");
    try {
      await submitPilotLead({
        ...result.data,
        sourceUrl: `${window.location.origin}${window.location.pathname}#pilot-waitlist`,
      });
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <section id="pilot-waitlist" aria-labelledby="pilot-title" className="scroll-mt-24 border-t border-border py-14 sm:py-20">
      <div className="container mx-auto grid max-w-4xl items-start gap-8 px-4 sm:grid-cols-2">
        <div>
          <h2 id="pilot-title" className="font-headline text-2xl font-bold text-foreground md:text-3xl">
            Try MaintenEase with your team
          </h2>
          <p className="mt-3 max-w-sm text-muted-foreground">
            Join the pilot waitlist and we’ll email you about trying one work order with your maintenance team. No account needed.
          </p>
        </div>
        {status === "sent" ? (
          <p role="status" className="rounded-md border border-border bg-card p-4">
            You’re on the waitlist. We’ll email you about the pilot.
          </p>
        ) : (
          <form aria-labelledby="pilot-title" noValidate onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label htmlFor="pilot-name">Name</Label>
              <Input className="mt-1.5" id="pilot-name" name="name" autoComplete="name" maxLength={120} required aria-invalid={!!fieldErrors.name} aria-describedby={fieldErrors.name ? "pilot-name-error" : undefined} />
              {fieldErrors.name && <p className="mt-1 text-sm text-destructive" id="pilot-name-error" role="alert">{fieldErrors.name[0]}</p>}
            </div>
            <div>
              <Label htmlFor="pilot-email">Work email</Label>
              <Input className="mt-1.5" id="pilot-email" name="email" type="email" autoComplete="email" maxLength={255} required aria-invalid={!!fieldErrors.email} aria-describedby={fieldErrors.email ? "pilot-email-error" : undefined} />
              {fieldErrors.email && <p className="mt-1 text-sm text-destructive" id="pilot-email-error" role="alert">{fieldErrors.email[0]}</p>}
            </div>
            <div>
              <Label htmlFor="pilot-company">Company (optional)</Label>
              <Input className="mt-1.5" id="pilot-company" name="company" autoComplete="organization" maxLength={160} aria-invalid={!!fieldErrors.company} aria-describedby={fieldErrors.company ? "pilot-company-error" : undefined} />
              {fieldErrors.company && <p className="mt-1 text-sm text-destructive" id="pilot-company-error" role="alert">{fieldErrors.company[0]}</p>}
            </div>
            <Button type="submit" size="lg" disabled={status === "sending"} className="w-full sm:w-auto">
              {status === "sending" ? "Joining…" : "Join the waitlist"}
            </Button>
            <p className="text-sm text-muted-foreground">
              We’ll use your email to follow up about the pilot. <Link to="/privacy" className="underline underline-offset-4">Privacy policy</Link>
            </p>
            {status === "failed" && <p role="alert" className="text-sm text-destructive">We couldn’t add you to the waitlist. Please try again.</p>}
          </form>
        )}
      </div>
    </section>
  );
}
