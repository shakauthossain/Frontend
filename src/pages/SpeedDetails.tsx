import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  RefreshCw,
  Mail,
  ExternalLink,
  Linkedin,
  Image,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
  Maximize2,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScreenshotLightbox } from "@/components/ScreenshotLightbox";
import { LoadingSpinner } from "@/components/LoadingComponents";
import { getLeads, Lead, API_BASE_URL, runSpeedTest } from "@/lib/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function SpeedDetailsPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState({ url: "", title: "" });
  const [pollingInterval, setPollingInterval] = useState<number | null>(null);

  const { data: leadsData, isLoading } = useQuery({
    queryKey: ["leads"],
    queryFn: () => getLeads(0, 100),
    refetchInterval: pollingInterval || false, // Poll if interval is set
  });

  const leads = leadsData?.leads || [];

  const lead = leads?.find((l) => l.id === Number(leadId));

  // Stop polling when we have results or after 3 minutes
  useEffect(() => {
    if (refreshing && lead) {
      // Check if we got new results (has both mobile and desktop scores)
      const hasMobileScore = lead.website_speed_mobile !== null && lead.website_speed_mobile !== undefined;
      const hasDesktopScore = lead.website_speed_web !== null && lead.website_speed_web !== undefined;
      
      if (hasMobileScore && hasDesktopScore) {
        setRefreshing(false);
        setPollingInterval(null);
        toast.success("Speed test completed!", {
          description: "Results have been updated.",
        });
      }
    }
  }, [lead, refreshing]);

  // Auto-stop polling after 3 minutes (safety measure)
  useEffect(() => {
    if (pollingInterval) {
      const timeout = setTimeout(() => {
        setPollingInterval(null);
        setRefreshing(false);
        toast.info("Speed test is taking longer than expected", {
          description: "Please check back later or refresh manually.",
        });
      }, 180000); // 3 minutes

      return () => clearTimeout(timeout);
    }
  }, [pollingInterval]);

  // Mutation for refreshing speed test
  const refreshSpeedTestMutation = useMutation({
    mutationFn: () => runSpeedTest(Number(leadId)),
    onSuccess: (data) => {
      toast.success("Speed test started!", {
        description: `Task ID: ${data.task_id}. This may take up to 2 minutes.`,
      });
      // Start polling every 5 seconds
      setPollingInterval(5000);
    },
    onError: (error: Error) => {
      toast.error("Failed to start speed test", {
        description: error.message,
      });
      setRefreshing(false);
    },
  });

  const handleRefreshSpeedTest = () => {
    setRefreshing(true);
    refreshSpeedTestMutation.mutate();
  };

  const getDomain = (url?: string) => {
    if (!url) return null;
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch {
      return url;
    }
  };

  const domain = getDomain(lead?.website_url);

  const openLightbox = (url: string, title: string) => {
    setLightboxImage({ url, title });
    setLightboxOpen(true);
  };

  // Extract and parse diagnostics from mobile metrics (prefer mobile, fallback to desktop)
  const parseMetrics = (metricsJson: string | null | undefined) => {
    if (!metricsJson) return {};
    try {
      return JSON.parse(metricsJson);
    } catch (e) {
      console.error('Failed to parse metrics:', e);
      return {};
    }
  };

  const metrics = parseMetrics(lead?.pagespeed_metrics_mobile) || parseMetrics(lead?.pagespeed_metrics_desktop) || {};
  
  const formatMetricValue = (key: string, value: any) => {
    if (typeof value === 'object' && value !== null) {
      return value.displayValue || value.numericValue?.toFixed(2) || 'N/A';
    }
    return value?.toString() || 'N/A';
  };

  const getRatingFromValue = (key: string, value: any) => {
    const numValue = typeof value === 'object' ? value.numericValue : parseFloat(value);
    if (isNaN(numValue)) return 'unknown';
    
    // Rating thresholds based on Core Web Vitals
    if (key.includes('first-contentful-paint')) {
      return numValue < 1800 ? 'good' : numValue < 3000 ? 'moderate' : 'poor';
    }
    if (key.includes('largest-contentful-paint')) {
      return numValue < 2500 ? 'good' : numValue < 4000 ? 'moderate' : 'poor';
    }
    if (key.includes('total-blocking-time')) {
      return numValue < 200 ? 'good' : numValue < 600 ? 'moderate' : 'poor';
    }
    if (key.includes('cumulative-layout-shift')) {
      return numValue < 0.1 ? 'good' : numValue < 0.25 ? 'moderate' : 'poor';
    }
    if (key.includes('speed-index')) {
      return numValue < 3400 ? 'good' : numValue < 5800 ? 'moderate' : 'poor';
    }
    return 'unknown';
  };

  const diagnostics = [
    {
      name: "First Contentful Paint (FCP)",
      value: formatMetricValue('first-contentful-paint', metrics['first-contentful-paint']),
      rating: getRatingFromValue('first-contentful-paint', metrics['first-contentful-paint']),
      description: "Time until the first text or image is rendered on the page.",
    },
    {
      name: "Largest Contentful Paint (LCP)",
      value: formatMetricValue('largest-contentful-paint', metrics['largest-contentful-paint']),
      rating: getRatingFromValue('largest-contentful-paint', metrics['largest-contentful-paint']),
      description: "Time until the largest content element is rendered.",
    },
    {
      name: "Total Blocking Time (TBT)",
      value: formatMetricValue('total-blocking-time', metrics['total-blocking-time']),
      rating: getRatingFromValue('total-blocking-time', metrics['total-blocking-time']),
      description: "Sum of all time periods where long tasks blocked the main thread.",
    },
    {
      name: "Cumulative Layout Shift (CLS)",
      value: formatMetricValue('cumulative-layout-shift', metrics['cumulative-layout-shift']),
      rating: getRatingFromValue('cumulative-layout-shift', metrics['cumulative-layout-shift']),
      description: "Measures visual stability and unexpected layout shifts.",
    },
    {
      name: "Speed Index",
      value: formatMetricValue('speed-index', metrics['speed-index']),
      rating: getRatingFromValue('speed-index', metrics['speed-index']),
      description: "How quickly the contents of a page are visibly populated.",
    },
  ];

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case "good":
        return "text-success";
      case "moderate":
        return "text-warning";
      case "poor":
        return "text-destructive";
      default:
        return "text-muted-foreground";
    }
  };

  const getRatingBadge = (rating: string) => {
    switch (rating) {
      case "good":
        return (
          <Badge className="bg-success/10 text-success border-success/20">
            <CheckCircle className="w-3 h-3 mr-1" />
            Good
          </Badge>
        );
      case "moderate":
        return (
          <Badge className="bg-warning/10 text-warning border-warning/20">
            <Clock className="w-3 h-3 mr-1" />
            Needs Work
          </Badge>
        );
      case "poor":
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive/20">
            <AlertCircle className="w-3 h-3 mr-1" />
            Poor
          </Badge>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Speed Details">
        <div className="space-y-6">
          <Skeleton className="h-32 w-full animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton 
                key={i} 
                className="h-32 animate-pulse" 
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
          <div className="flex justify-center py-8">
            <LoadingSpinner size="lg" text="Loading performance data..." />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!lead) {
    return (
      <DashboardLayout title="Speed Details">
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
    <DashboardLayout title="Speed Details">
      <div className="space-y-6">
        {/* Back button and header */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" asChild>
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <Button
            variant="outline"
            disabled={refreshing}
            onClick={handleRefreshSpeedTest}
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh Speed Test
          </Button>
        </div>

        {/* Lead info card */}
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0 flex-1">
                <h2 className="text-lg sm:text-xl md:text-2xl font-bold break-words">
                  {lead.contact_name || `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Unknown'}
                  {lead.company && ` - ${lead.company}`}
                </h2>
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2">
                  <a
                    href={`mailto:${lead.email}`}
                    className="flex items-center gap-1 text-xs sm:text-sm text-primary hover:underline break-all"
                  >
                    <Mail className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                    <span className="truncate max-w-[200px] sm:max-w-none">{lead.email}</span>
                  </a>
                  {lead.website_url && (
                    <a
                      href={lead.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs sm:text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      <span className="truncate max-w-[150px] sm:max-w-none">{domain}</span>
                    </a>
                  )}
                  {lead.linkedin_url && (
                    <a
                      href={lead.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs sm:text-sm text-primary hover:underline whitespace-nowrap"
                    >
                      <Linkedin className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                      LinkedIn
                    </a>
                  )}
                </div>
              </div>
              <Button variant="gradient" asChild className="w-full md:w-auto">
                <Link to={`/mail/${lead.id}`}>
                  <Mail className="w-4 h-4 mr-2" />
                  Generate Email
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Performance scores */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
          <Card className="text-center">
            <CardContent className="p-4 sm:p-6">
              <PerformanceMeter
                score={lead.website_speed_web || lead.web_speed}
                type="web"
                size="lg"
                className="mx-auto"
              />
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="p-4 sm:p-6">
              <PerformanceMeter
                score={lead.website_speed_mobile || lead.mobile_speed}
                type="mobile"
                size="lg"
                className="mx-auto"
              />
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="p-4 sm:p-6">
              <PerformanceMeter
                score={lead.accessibility_score}
                type="accessibility"
                size="lg"
                className="mx-auto"
              />
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="p-4 sm:p-6">
              <PerformanceMeter
                score={lead.seo_score}
                type="seo"
                size="lg"
                className="mx-auto"
              />
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="p-4 sm:p-6">
              <PerformanceMeter
                score={lead.best_practices_score}
                type="best-practices"
                size="lg"
                className="mx-auto"
              />
            </CardContent>
          </Card>
        </div>

        {/* Screenshots */}
        <Card>
          <CardHeader className="px-4 sm:px-6 py-4 sm:py-6">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
              <Image className="w-4 h-4 sm:w-5 sm:h-5" />
              Screenshots
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {/* Desktop PageSpeed Screenshot */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Desktop PageSpeed
                </p>
                {lead.screenshot_url_web ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.screenshot_url_web || '', 'Desktop PageSpeed')}
                  >
                    <img
                      src={lead.screenshot_url_web}
                      alt="Desktop PageSpeed"
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <Maximize2 className="w-8 h-8 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border bg-muted flex flex-col items-center justify-center text-muted-foreground">
                    <Image className="w-8 h-8 mb-2" />
                    <span className="text-sm">No screenshot available</span>
                  </div>
                )}
              </div>

              {/* Mobile PageSpeed Screenshot */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Mobile PageSpeed
                </p>
                {lead.screenshot_url_mobile ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.screenshot_url_mobile || '', 'Mobile PageSpeed')}
                  >
                    <img
                      src={lead.screenshot_url_mobile}
                      alt="Mobile PageSpeed"
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <Maximize2 className="w-8 h-8 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border bg-muted flex flex-col items-center justify-center text-muted-foreground">
                    <Image className="w-8 h-8 mb-2" />
                    <span className="text-sm">No screenshot available</span>
                  </div>
                )}
              </div>

              {/* Recommendations Screenshot */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Recommendations
                </p>
                {lead.recommendations_screenshot_url ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.recommendations_screenshot_url || '', 'Performance Recommendations')}
                  >
                    <img
                      src={lead.recommendations_screenshot_url}
                      alt="Recommendations"
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <Maximize2 className="w-8 h-8 text-white" />
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video rounded-lg border bg-muted flex flex-col items-center justify-center text-muted-foreground">
                    <Image className="w-8 h-8 mb-2" />
                    <span className="text-sm">No screenshot available</span>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Diagnostics */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Diagnostics</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {diagnostics.map((diag, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center justify-between w-full pr-4">
                      <span>{diag.name}</span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono font-semibold ${getRatingColor(
                            diag.rating
                          )}`}
                        >
                          {diag.value}
                        </span>
                        {getRatingBadge(diag.rating)}
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">{diag.description}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>

      {/* Screenshot Lightbox */}
      <ScreenshotLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        imageUrl={lightboxImage.url}
        title={lightboxImage.title}
      />
    </DashboardLayout>
  );
}
