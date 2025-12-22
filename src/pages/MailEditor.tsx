import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  ArrowLeft,
  RefreshCw,
  Send,
  Save,
  Sparkles,
  Mail,
  ExternalLink,
  Loader2,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/LoadingComponents";
import { getLeads, getPunchlines, generateEmail, sendEmail, processPunchlines, Lead } from "@/lib/api";
import { startJobWithTracking } from "@/lib/taskTracker";

export default function MailEditorPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [subject, setSubject] = useState("Improve Your Website Performance");
  const [emailBody, setEmailBody] = useState("");
  const [copied, setCopied] = useState(false);
  const [isRegeneratingPunchlines, setIsRegeneratingPunchlines] = useState(false);

  const { data: leadsData, isLoading: leadsLoading } = useQuery({
    queryKey: ["leads"],
    queryFn: () => getLeads(0, 100),
  });

  const leads = leadsData?.leads || [];

  const lead = leads?.find((l) => l.id === Number(leadId));

  const { data: punchlines, isLoading: punchlinesLoading, refetch: refetchPunchlines } = useQuery({
    queryKey: ["punchlines", leadId],
    queryFn: () => getPunchlines(Number(leadId)),
    enabled: !!leadId,
  });

  const generateMutation = useMutation({
    mutationFn: () => generateEmail(Number(leadId)),
    onSuccess: (data) => {
      setEmailBody(data.body);
      setSubject(data.subject);
      toast({
        title: "Email Generated",
        description: "AI has generated a personalized email for this lead.",
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate email. Please try again.",
        variant: "destructive",
      });
    },
  });

  const sendMutation = useMutation({
    mutationFn: () => sendEmail(Number(leadId), emailBody, subject),
    onSuccess: () => {
      toast({
        title: "Email Sent",
        description: "Your email has been sent successfully!",
      });
      navigate("/dashboard");
    },
    onError: (error) => {
      toast({
        title: "Send Failed",
        description: error instanceof Error ? error.message : "Failed to send email. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCopy = async () => {
    await navigator.clipboard.writeText(emailBody);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegeneratePunchlines = async () => {
    if (!leadId) return;
    
    setIsRegeneratingPunchlines(true);
    await startJobWithTracking(
      () => processPunchlines(Number(leadId)),
      {
        startTitle: "Regenerating Punchlines",
        startDescription: "AI is generating new punchlines for this lead...",
        successTitle: "Punchlines Regenerated",
        successDescription: "New AI-generated punchlines are ready",
        errorTitle: "Regeneration Failed",
        errorDescription: "Failed to regenerate punchlines",
        onComplete: () => {
          refetchPunchlines();
          setIsRegeneratingPunchlines(false);
        },
      }
    );
  };

  if (leadsLoading) {
    return (
      <DashboardLayout title="Email Editor">
        <div className="space-y-6">
          <Skeleton className="h-32 w-full animate-pulse" />
          <Skeleton className="h-48 w-full animate-pulse" style={{ animationDelay: '100ms' }} />
          <Skeleton className="h-96 w-full animate-pulse" style={{ animationDelay: '200ms' }} />
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" text="Loading editor..." />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!lead) {
    return (
      <DashboardLayout title="Email Editor">
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-h2 mb-2">Lead Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The lead you're looking for doesn't exist.
          </p>
          <Button variant="gradient" onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Email Editor">
      <div className="space-y-6">
        {/* Back button */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" asChild>
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left column - Lead info and punchlines */}
          <div className="space-y-6">
            {/* Lead info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Lead Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-semibold text-lg">
                    {lead.first_name} {lead.last_name}
                  </p>
                  <p className="text-muted-foreground">{lead.company}</p>
                  {lead.title && (
                    <p className="text-sm text-muted-foreground">{lead.title}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <a
                    href={`mailto:${lead.email}`}
                    className="text-sm text-primary hover:underline"
                  >
                    {lead.email}
                  </a>
                </div>

                {lead.website_url && (
                  <div className="flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-muted-foreground" />
                    <a
                      href={lead.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline truncate"
                    >
                      {lead.website_url}
                    </a>
                  </div>
                )}

                {/* Performance summary */}
                <div className="pt-4 border-t flex justify-center gap-4">
                  <PerformanceMeter
                    score={lead.website_speed_web || lead.web_speed}
                    type="web"
                    size="sm"
                  />
                  <PerformanceMeter
                    score={lead.website_speed_mobile || lead.mobile_speed}
                    type="mobile"
                    size="sm"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Punchlines */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-accent" />
                  AI Punchlines
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleRegeneratePunchlines}
                  disabled={isRegeneratingPunchlines || punchlinesLoading}
                >
                  <RefreshCw className={`w-4 h-4 ${isRegeneratingPunchlines ? 'animate-spin' : ''}`} />
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {punchlinesLoading ? (
                  <>
                    <Skeleton className="h-16 animate-pulse" />
                    <Skeleton className="h-16 animate-pulse" style={{ animationDelay: '100ms' }} />
                    <Skeleton className="h-16 animate-pulse" style={{ animationDelay: '200ms' }} />
                  </>
                ) : punchlines ? (
                  <>
                    {punchlines.punchline1 && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <p className="text-sm font-medium text-primary mb-1">
                          Speed Insight
                        </p>
                        <p className="text-sm">{punchlines.punchline1}</p>
                      </div>
                    )}
                    {punchlines.punchline2 && (
                      <div className="p-3 rounded-lg bg-accent/5 border border-accent/10">
                        <p className="text-sm font-medium text-accent mb-1">
                          SEO Insight
                        </p>
                        <p className="text-sm">{punchlines.punchline2}</p>
                      </div>
                    )}
                    {punchlines.punchline3 && (
                      <div className="p-3 rounded-lg bg-success/5 border border-success/10">
                        <p className="text-sm font-medium text-success mb-1">
                          Competitive Edge
                        </p>
                        <p className="text-sm">{punchlines.punchline3}</p>
                      </div>
                    )}
                    {!punchlines.punchline1 &&
                      !punchlines.punchline2 &&
                      !punchlines.punchline3 && (
                        <div className="text-center py-6 text-muted-foreground">
                          <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No punchlines generated yet</p>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="mt-2"
                            onClick={handleRegeneratePunchlines}
                            disabled={isRegeneratingPunchlines}
                          >
                            {isRegeneratingPunchlines ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <Sparkles className="w-4 h-4 mr-2" />
                            )}
                            Generate Punchlines
                          </Button>
                        </div>
                      )}
                  </>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Generate AI punchlines first</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right column - Email editor */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    Compose Email
                  </CardTitle>
                  <Button
                    variant="gradient"
                    size="sm"
                    onClick={() => generateMutation.mutate()}
                    disabled={generateMutation.isPending}
                  >
                    {generateMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Sparkles className="w-4 h-4 mr-2" />
                    )}
                    Generate Email
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Subject */}
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject Line</Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enter email subject..."
                  />
                </div>

                {/* Email body */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="body">Email Body</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCopy}
                      disabled={!emailBody}
                    >
                      {copied ? (
                        <Check className="w-4 h-4 mr-1" />
                      ) : (
                        <Copy className="w-4 h-4 mr-1" />
                      )}
                      {copied ? "Copied!" : "Copy"}
                    </Button>
                  </div>
                  <Textarea
                    id="body"
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Write your email here or click 'Generate Email' to let AI create it for you..."
                    className="min-h-[400px] font-mono text-sm"
                  />
                </div>

                {/* Template variables info */}
                <div className="p-3 rounded-lg bg-muted text-sm">
                  <p className="font-medium mb-1">Available Variables:</p>
                  <p className="text-muted-foreground">
                    {"{first_name}"} • {"{company}"} • {"{website_url}"}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1">
                    <Save className="w-4 h-4 mr-2" />
                    Save Draft
                  </Button>
                  <Button
                    variant="gradient"
                    className="flex-1"
                    onClick={() => sendMutation.mutate()}
                    disabled={sendMutation.isPending || !emailBody}
                  >
                    {sendMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    Send Email
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
