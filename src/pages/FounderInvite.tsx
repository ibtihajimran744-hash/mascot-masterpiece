import { useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router";
import { api } from "@/convex/_generated/api";
import { useQuery, useMutation } from "convex/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Loader2, CheckCircle2, ArrowRight, Shield, Lock } from "lucide-react";

function PageLoading() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <Loader2 className="size-10 text-primary animate-spin" />
      <p className="text-sm text-muted-foreground">Verifying your invitation…</p>
    </div>
  );
}

function ExpiredInvite({ token }: { token: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="rounded-full bg-muted/60 p-4">
        <Shield className="size-6 text-muted-foreground" />
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Invitation no longer valid</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          This invitation link has expired or is no longer valid. Founding Partner invitations are
          time-limited to protect privacy.
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" asChild={true}>
        <Link to="/" className="flex items-center gap-2">
          Return to homepage <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}

function AlreadyJoined({ name, email }: { name: string | null; email: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="rounded-full bg-emerald-100 p-4">
        <CheckCircle2 className="size-6 text-emerald-600" />
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">You&apos;re already a Founding Partner</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {name ? `Thanks, ${name.split(" ")[0]}. ` : "Thanks. "}
          We already have your Founding Partner application on file using the email{" "}
          <span className="font-medium text-foreground">{email}</span>.
        </p>
      </div>
      <Button type="button" variant="outline" size="sm" asChild={true}>
        <Link to="/" className="flex items-center gap-2">
          Return to homepage <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  );
}

export default function FounderInvite() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";

  // Verify the token reactively.
  const tokenInfo = useQuery(
    api.foundingPartnerEmail.verifyFoundingInviteToken,
    token ? { token } : "skip",
  );

  const verifyState =
    tokenInfo === undefined
      ? ("loading" as const)
      : tokenInfo === null
        ? ("invalid" as const)
        : tokenInfo.alreadyJoined
          ? ("valid" as const)
          : tokenInfo.ok
            ? ("valid" as const)
            : ("invalid" as const);

  const invite =
    verifyState === "valid" && tokenInfo && !tokenInfo.alreadyJoined
      ? {
          email: tokenInfo.email,
          name: tokenInfo.name ?? null,
          institutionName: tokenInfo.institutionName ?? null,
          institutionWebsite: tokenInfo.institutionWebsite ?? null,
          role: tokenInfo.role ?? null,
        }
      : verifyState === "valid" && tokenInfo?.alreadyJoined
        ? {
            email: tokenInfo.email,
            name: tokenInfo.name ?? null,
            institutionName: null,
            institutionWebsite: null,
            role: null,
          }
        : null;

  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [acceptError, setAcceptError] = useState("");

  const [phone, setPhone] = useState("");
  const [preferredSlug, setPreferredSlug] = useState("");


  const acceptInvite = useMutation(api.foundingPartnerEmail.acceptFoundingInvite);

  const handleAccept = async () => {
    setAccepting(true);
    setAcceptError("");
    try {
      await acceptInvite({
        token,
        phone: phone.trim() || undefined,
        preferredSlug: preferredSlug.trim() || undefined,
      });
      setAccepted(true);
      toast.success("You're now a Founding Partner! We'll be in touch.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not complete your registration.";
      setAcceptError(message);
      toast.error(message);
    } finally {
      setAccepting(false);
    }
  };

  if (verifyState === "loading") {
    return <PageLoading />;
  }

  if (verifyState === "invalid" || !token) {
    return <ExpiredInvite token={token} />;
  }

  if (tokenInfo?.alreadyJoined) {
    return <AlreadyJoined name={tokenInfo.name ?? null} email={tokenInfo.email} />;
  }

  return (
    <div className="flex flex-col bg-background">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-border/50 px-6 py-3 sm:px-8">
        <Link to="/" className="flex items-center gap-2 transition-opacity hover:opacity-70">
          <img src="/logo.svg" alt="Zorbi" className="h-7 w-7" />
          <span className="text-sm font-bold tracking-tight">Zorbi</span>
        </Link>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" />
          Secure invitation
        </div>
      </header>

      <main className="mx-auto flex flex-1 items-start justify-center px-6 pb-12 pt-8 sm:px-8">
        <div className="w-full max-w-xl">
          {/* Token badge */}
          <div className="mb-6 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="font-mono text-[10px]">
              Invitation
            </Badge>
            <span> Secured with an opaque token — no personal data in the link.</span>
          </div>

          <Card>
            <CardHeader>
              <Badge variant="outline" className="mb-2">
                Founding Partner
              </Badge>
              <CardTitle className="text-xl">Explore the Founding Partner Program</CardTitle>
              <CardDescription>
                You asked to hear more about the Zorbi Founding Plan. Confirm your interest below to
                reserve a founding position for your institution.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Existing info banner */}
              {invite && (
                <div className="rounded-xl border border-emerald-200/60 bg-emerald-50/60 p-4 text-sm">
                  <p className="font-medium text-emerald-800">
                    <CheckCircle2 className="mr-1.5 size-4 text-emerald-500" />
                    We already have your details on file
                  </p>
                  <p className="mt-1 text-emerald-700/80">
                    You won&apos;t need to re-enter your name, email, or institution. We&apos;ll use the
                    information you provided when you joined the waitlist.
                  </p>
                  <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs text-emerald-700/80">
                    {invite.name && (
                      <div>
                        <dt className="text-muted-foreground">Name</dt>
                        <dd>{invite.name}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-muted-foreground">Email</dt>
                      <dd className="font-mono text-[11px]">{invite.email}</dd>
                    </div>
                    {invite.institutionName && (
                      <div>
                        <dt className="text-muted-foreground">Institution</dt>
                        <dd>{invite.institutionName}</dd>
                      </div>
                    )}
                    {invite.role && (
                      <div>
                        <dt className="text-muted-foreground">Role</dt>
                        <dd>{invite.role}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {/* Optional extra info */}
              <div className="grid gap-3">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Phone number (optional)
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="h-9 text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Preferred member slug (optional)
                  <Input
                    type="text"
                    value={preferredSlug}
                    onChange={(e) => setPreferredSlug(e.target.value)}
                    placeholder="my-school"
                    className="h-9 text-sm"
                    maxLength={30}
                  />
                </label>
              </div>

              {acceptError && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                  {acceptError}
                </div>
              )}

              {accepted ? (
                <div className="rounded-xl border border-emerald-200/60 bg-emerald-50/60 p-5 text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <CheckCircle2 className="size-5 text-emerald-500" />
                    <span className="font-medium text-emerald-800">You&apos;re in.</span>
                  </div>
                  <p className="text-sm text-emerald-700/80">
                    Your Founding Partner application has been submitted. The Zorbi team will review it
                    and be in touch.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => navigate("/")}
                  >
                    Return to homepage
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  onClick={handleAccept}
                  disabled={accepting}
                >
                  {accepting ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Registering…
                    </>
                  ) : (
                    <>
                      Become a Founding Partner
                      <ArrowRight className="ml-2 size-4" />
                    </>
                  )}
                </Button>
              )}

              <p className="text-center text-xs text-muted-foreground">
                By registering, you agree to be contacted about the Zorbi Founding Plan. We never share
                your information with third parties.
              </p>
            </CardContent>
          </Card>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Questions? Email{" "}
            <a href="mailto:support@zorbi.site" className="text-primary underline underline-offset-2">
              support@zorbi.site
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
