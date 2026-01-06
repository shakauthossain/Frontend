import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  RefreshCw,
  Mail,
  Image,
  AlertCircle,
  Loader2,
  Maximize2,
  Monitor,
  Smartphone,
  Globe,
  BarChart3,
  Gauge,
  AlertTriangle,
  Lightbulb,
  Clock,
  Server,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScreenshotLightbox } from "@/components/ScreenshotLightbox";
import { LoadingSpinner } from "@/components/LoadingComponents";
import { getLead, runSpeedTest } from "@/lib/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";

// Types for parsed metrics
interface MetricValue {
  displayValue?: string;
  numericValue?: number;
  score?: number;
}

interface ParsedMetrics {
  [key: string]: MetricValue | any;
}

interface AuditItem {
  id: string;
  title: string;
  description?: string;
  score?: number;
  displayValue?: string;
  numericValue?: number;
  details?: {
    items?: any[];
    overallSavingsMs?: number;
    overallSavingsBytes?: number;
  };
}

interface TimingItem {
  name: string;
  duration: number;
}

export default function SpeedDetailsPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState({ url: "", title: "" });
  const [pollingInterval, setPollingInterval] = useState<number | null>(null);
  const [initialScores, setInitialScores] = useState<{ mobile: number | null; desktop: number | null } | null>(null);

  const { data: lead, isLoading } = useQuery({
    queryKey: ["lead", leadId],
    queryFn: () => getLead(Number(leadId)),
    refetchInterval: pollingInterval || false,
    enabled: !!leadId,
  });

  // Track when speed test completes by comparing with initial scores
  useEffect(() => {
    if (refreshing && lead && initialScores) {
      const currentMobile = lead.website_speed_mobile;
      const currentDesktop = lead.website_speed_web;
      
      // Check if scores have changed from initial values (test completed with new data)
      const mobileChanged = currentMobile !== initialScores.mobile;
      const desktopChanged = currentDesktop !== initialScores.desktop;
      
      if (mobileChanged || desktopChanged) {
        setRefreshing(false);
        setPollingInterval(null);
        setInitialScores(null);
        toast.success("Speed test completed!", {
          description: "Results have been updated.",
        });
      }
    }
  }, [lead, refreshing, initialScores]);

  useEffect(() => {
    if (pollingInterval) {
      const timeout = setTimeout(() => {
        setPollingInterval(null);
        setRefreshing(false);
        setInitialScores(null);
        toast.info("Speed test is taking longer than expected", {
          description: "Please check back later or refresh manually.",
        });
      }, 180000);

      return () => clearTimeout(timeout);
    }
  }, [pollingInterval]);

  const refreshSpeedTestMutation = useMutation({
    mutationFn: () => runSpeedTest(Number(leadId)),
    onSuccess: (data) => {
      toast.success("Speed test started!", {
        description: `Task ID: ${data.task_id}. This may take up to 2 minutes.`,
      });
      setPollingInterval(5000);
    },
    onError: (error: Error) => {
      toast.error("Failed to start speed test", {
        description: error.message,
      });
      setRefreshing(false);
      setInitialScores(null);
    },
  });

  const handleRefreshSpeedTest = () => {
    // Capture current scores before starting the test
    setInitialScores({
      mobile: lead?.website_speed_mobile ?? null,
      desktop: lead?.website_speed_web ?? null,
    });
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

  // Parse metrics JSON - handle multiple formats from backend
  const parseMetrics = (metricsJson: string | null | undefined): ParsedMetrics => {
    if (!metricsJson) return {};
    try {
      const parsed = JSON.parse(metricsJson);
      // New format: { audits: { ... } }
      if (parsed.audits) {
        return parsed;
      }
      // Old format: check if data is nested in raw_data (from backend pagespeed.py)
      if (parsed.raw_data?.lighthouseResult) {
        return parsed.raw_data.lighthouseResult;
      }
      // Check if it's directly the lighthouseResult
      if (parsed.lighthouseResult) {
        return parsed.lighthouseResult;
      }
      // If it's the old format with just metric keys at top level
      // Wrap it in audits for compatibility
      if (parsed['first-contentful-paint'] || parsed['largest-contentful-paint']) {
        return { audits: parsed };
      }
      return parsed;
    } catch (e) {
      console.error('Failed to parse metrics:', e);
      return {};
    }
  };

  const mobileMetrics = parseMetrics(lead?.pagespeed_metrics_mobile);
  const desktopMetrics = parseMetrics(lead?.pagespeed_metrics_desktop);

  // Helper to format time values
  const formatTime = (ms: number | undefined): string => {
    if (ms === undefined || ms === null) return 'N/A';
    if (ms < 1000) return `${Math.round(ms)} ms`;
    return `${(ms / 1000).toFixed(1)} s`;
  };

  // Helper to format bytes
  const formatBytes = (bytes: number | undefined): string => {
    if (bytes === undefined || bytes === null) return 'N/A';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get metric from audits
  const getAuditMetric = (metrics: ParsedMetrics, key: string): any => {
    const audits = metrics.audits || metrics;
    return audits?.[key];
  };

  // Get metric display value
  const getMetricDisplay = (metrics: ParsedMetrics, key: string): string => {
    const audit = getAuditMetric(metrics, key);
    if (!audit) return 'N/A';
    return audit.displayValue || formatTime(audit.numericValue) || 'N/A';
  };

  // Get metric numeric value
  const getMetricNumeric = (metrics: ParsedMetrics, key: string): number | null => {
    const audit = getAuditMetric(metrics, key);
    if (!audit) return null;
    return audit.numericValue ?? null;
  };

  // Get rating from metric value
  const getRating = (key: string, value: number | null): 'good' | 'moderate' | 'poor' | 'unknown' => {
    if (value === null) return 'unknown';
    
    const thresholds: Record<string, [number, number]> = {
      'first-contentful-paint': [1800, 3000],
      'largest-contentful-paint': [2500, 4000],
      'total-blocking-time': [200, 600],
      'cumulative-layout-shift': [0.1, 0.25],
      'speed-index': [3400, 5800],
      'interactive': [3800, 7300],
    };

    const threshold = thresholds[key];
    if (!threshold) return 'unknown';

    if (value <= threshold[0]) return 'good';
    if (value <= threshold[1]) return 'moderate';
    return 'poor';
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case "good": return "text-green-500";
      case "moderate": return "text-orange-500";
      case "poor": return "text-red-500";
      default: return "text-muted-foreground";
    }
  };

  const getRatingBgColor = (rating: string) => {
    switch (rating) {
      case "good": return "bg-green-500";
      case "moderate": return "bg-orange-500";
      case "poor": return "bg-red-500";
      default: return "bg-muted";
    }
  };

  // Core performance metrics
  const coreMetrics = [
    { key: 'first-contentful-paint', name: 'First Contentful Paint', shortName: 'FCP' },
    { key: 'largest-contentful-paint', name: 'Largest Contentful Paint', shortName: 'LCP' },
    { key: 'total-blocking-time', name: 'Total Blocking Time', shortName: 'TBT' },
    { key: 'cumulative-layout-shift', name: 'Cumulative Layout Shift', shortName: 'CLS' },
    { key: 'speed-index', name: 'Speed Index', shortName: 'SI' },
  ];

  // Extract recommendations/opportunities from metrics
  const getRecommendations = (metrics: ParsedMetrics): AuditItem[] => {
    const audits = metrics.audits || {};
    const recommendations: AuditItem[] = [];

    // Map of audit keys to user-friendly titles and descriptions
    const opportunityMap: Record<string, { title: string; description: string }> = {
      'unused-css-rules': {
        title: 'Unused styling slowing things down',
        description: "Your website loads styling code that it doesn't actually use. Removing this will improve speed."
      },
      'render-blocking-resources': {
        title: 'Some files block the page from loading',
        description: 'Some files prevent your page from showing up quickly. We can fix this by reorganizing how they load.'
      },
      'unused-javascript': {
        title: 'Unused JavaScript code',
        description: 'Remove unused JavaScript to reduce bytes consumed by network activity.'
      },
      'modern-image-formats': {
        title: 'Serve images in modern formats',
        description: 'Image formats like WebP and AVIF often provide better compression than PNG or JPEG.'
      },
      'uses-optimized-images': {
        title: 'Images not optimized',
        description: 'Optimized images load faster and consume less cellular data.'
      },
      'uses-text-compression': {
        title: 'Enable text compression',
        description: 'Text-based resources should be served with compression (gzip, deflate or brotli).'
      },
      'uses-responsive-images': {
        title: 'Properly size images',
        description: 'Serve images that are appropriately-sized to save cellular data and improve load time.'
      },
      'unminified-css': {
        title: 'Minify CSS',
        description: 'Minifying CSS files can reduce network payload sizes.'
      },
      'unminified-javascript': {
        title: 'Minify JavaScript',
        description: 'Minifying JavaScript files can reduce payload sizes and script parse time.'
      },
      'legacy-javascript': {
        title: 'Avoid serving legacy JavaScript',
        description: 'Polyfills and transforms enable legacy browsers to use new JavaScript features.'
      },
    };

    Object.entries(opportunityMap).forEach(([key, info]) => {
      const audit = audits[key];
      if (audit && audit.score !== undefined && audit.score < 1) {
        recommendations.push({
          id: key,
          title: info.title,
          description: info.description,
          score: audit.score,
          displayValue: audit.displayValue,
          details: audit.details,
        });
      }
    });

    // Sort by score (lower score = more important)
    recommendations.sort((a, b) => (a.score || 0) - (b.score || 0));
    return recommendations.slice(0, 5);
  };

  // Extract timing breakdown from mainthread-work-breakdown
  const getTimingBreakdown = (metrics: ParsedMetrics): TimingItem[] => {
    const audits = metrics.audits || {};
    const mainThreadWork = audits['mainthread-work-breakdown'];
    if (!mainThreadWork?.details?.items) return [];

    const labelMap: Record<string, string> = {
      'scriptEvaluation': 'Running code',
      'other': 'Other tasks',
      'styleLayout': 'Organizing layout',
      'scriptParseCompile': 'Script Parsing & Compilation',
      'paintCompositeRender': 'Drawing the page',
      'parseHTML': 'Parse HTML & CSS',
      'garbageCollection': 'Garbage Collection',
    };

    return mainThreadWork.details.items
      .slice(0, 7)
      .map((item: any) => ({
        name: labelMap[item.group] || item.groupLabel || item.group,
        duration: item.duration,
      }));
  };

  // Extract network timing from network-rtt (Round Trip Time) audit
  const getNetworkTiming = (metrics: ParsedMetrics): { slowest: number; items: { url: string; time: number }[] } => {
    const audits = metrics.audits || {};
    
    // Try network-rtt first (more accurate for connection speed)
    const networkRtt = audits['network-rtt'];
    if (networkRtt?.details?.items && networkRtt.details.items.length > 0) {
      const items = networkRtt.details.items
        .filter((item: any) => item.rtt > 0 && item.origin)
        .map((item: any) => {
          let hostname = item.origin;
          try {
            hostname = new URL(item.origin).hostname;
          } catch {}
          return {
            url: hostname,
            time: item.rtt, // RTT is in milliseconds
          };
        })
        .sort((a: any, b: any) => b.time - a.time)
        .slice(0, 5);

      const slowest = items.length > 0 ? Math.max(...items.map((i: any) => i.time)) : 0;
      if (items.length > 0) {
        return { slowest, items };
      }
    }
    
    // Fallback to network-server-latency
    const serverLatency = audits['network-server-latency'];
    if (serverLatency?.details?.items && serverLatency.details.items.length > 0) {
      const items = serverLatency.details.items
        .filter((item: any) => item.serverResponseTime > 0 && item.origin)
        .map((item: any) => {
          let hostname = item.origin;
          try {
            hostname = new URL(item.origin).hostname;
          } catch {}
          return {
            url: hostname,
            time: item.serverResponseTime,
          };
        })
        .sort((a: any, b: any) => b.time - a.time)
        .slice(0, 5);

      const slowest = items.length > 0 ? Math.max(...items.map((i: any) => i.time)) : 0;
      if (items.length > 0) {
        return { slowest, items };
      }
    }
    
    // Final fallback: network-requests with transfer time calculation
    const networkRequests = audits['network-requests'];
    if (!networkRequests?.details?.items) return { slowest: 0, items: [] };

    try {
      const items = networkRequests.details.items
        .filter((item: any) => item.transferSize > 0 && item.url)
        .map((item: any) => {
          let hostname = item.url;
          try {
            hostname = new URL(item.url).hostname;
          } catch {}
          // Calculate time from available fields
          const time = item.networkRequestTime || 
                       ((item.endTime || 0) - (item.startTime || 0)) ||
                       0;
          return {
            url: hostname,
            time: time,
          };
        })
        .filter((item: any) => item.time > 0)
        .sort((a: any, b: any) => b.time - a.time)
        .slice(0, 5);

      const slowest = items.length > 0 ? Math.max(...items.map((i: any) => i.time)) : 0;
      return { slowest, items };
    } catch {
      return { slowest: 0, items: [] };
    }
  };

  // Extract statistics from diagnostics audit
  const getStatistics = (metrics: ParsedMetrics) => {
    const audits = metrics.audits || {};
    const diagnostics = audits['diagnostics'];
    const details = diagnostics?.details?.items?.[0] || {};

    return {
      numRequests: details.numRequests || 0,
      numScripts: details.numScripts || 0,
      numStylesheets: details.numStylesheets || 0,
      numFonts: details.numFonts || 0,
      numTasks: details.numTasks || 0,
      numTasksOver10ms: details.numTasksOver10ms || 0,
      numTasksOver25ms: details.numTasksOver25ms || 0,
      numTasksOver50ms: details.numTasksOver50ms || 0,
      numTasksOver100ms: details.numTasksOver100ms || 0,
      numTasksOver500ms: details.numTasksOver500ms || 0,
      totalByteWeight: details.totalByteWeight || 0,
      totalTaskTime: details.totalTaskTime || 0,
      mainDocumentTransferSize: details.mainDocumentTransferSize || 0,
      maxRtt: details.maxRtt || 0,
      maxServerLatency: details.maxServerLatency || 0,
    };
  };

  const mobileRecommendations = getRecommendations(mobileMetrics);
  const mobileTiming = getTimingBreakdown(mobileMetrics);
  const mobileNetwork = getNetworkTiming(mobileMetrics);
  const mobileStats = getStatistics(mobileMetrics);

  // Calculate total timing
  const totalTiming = mobileTiming.reduce((sum, t) => sum + t.duration, 0);

  // Render performance metrics row
  const renderMetricsRow = (metrics: ParsedMetrics) => (
    <div className="space-y-3">
      {coreMetrics.map((metric) => {
        const value = getMetricNumeric(metrics, metric.key);
        const display = getMetricDisplay(metrics, metric.key);
        const rating = getRating(metric.key, value);
        
        return (
          <div key={metric.key} className="flex items-center justify-between py-2 border-b last:border-0">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${getRatingBgColor(rating)}`} />
              <span className="text-sm">{metric.name}</span>
            </div>
            <span className={`font-mono font-semibold ${getRatingColor(rating)}`}>
              {display}
            </span>
          </div>
        );
      })}
    </div>
  );

  if (isLoading) {
    return (
      <DashboardLayout title="Website Speed Analysis">
        <div className="space-y-6">
          <Skeleton className="h-32 w-full animate-pulse" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-64 animate-pulse" />
            <Skeleton className="h-64 animate-pulse" />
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
      <DashboardLayout title="Website Speed Analysis">
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Lead Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The lead you're looking for doesn't exist.
          </p>
          <Button variant="default" onClick={() => navigate("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Website Speed Analysis">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/speed-analysis">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Website Speed Analysis</h1>
              <p className="text-sm text-muted-foreground">Performance metrics and detailed insights</p>
            </div>
          </div>
          <Button
            variant="default"
            disabled={refreshing}
            onClick={handleRefreshSpeedTest}
            className="bg-blue-600 hover:bg-blue-700 min-w-[180px]"
          >
            {refreshing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Running Test...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Run New Speed Test
              </>
            )}
          </Button>
        </div>

        {/* Lead Information Card */}
        <Card className="bg-slate-50 dark:bg-slate-900/50">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
              <Gauge className="w-4 h-4" />
              Lead Information
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Contact Details</p>
                <p className="font-semibold">{lead.contact_name || `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || 'Unknown'}</p>
                {lead.email && (
                  <a href={`mailto:${lead.email}`} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {lead.email}
                  </a>
                )}
                {lead.title && <p className="text-sm text-muted-foreground">{lead.title}</p>}
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Company</p>
                <p className="font-semibold">{lead.company || 'N/A'}</p>
                {lead.website_url && (
                  <a 
                    href={lead.website_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-green-600 hover:underline flex items-center gap-1"
                  >
                    <Globe className="w-3 h-3" />
                    Visit Website
                  </a>
                )}
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Desktop Score</p>
                <p className="text-4xl font-bold text-green-500">{lead.website_speed_web ?? '--'}</p>
                <Badge variant="outline" className="mt-1 bg-green-500/10 text-green-600 border-green-500/20">
                  {lead.website_speed_web ? `${lead.website_speed_web}/100` : 'N/A'}
                </Badge>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Mobile Score</p>
                <p className="text-4xl font-bold text-orange-500">{lead.website_speed_mobile ?? '--'}</p>
                <Badge variant="outline" className="mt-1 bg-orange-500/10 text-orange-600 border-orange-500/20">
                  {lead.website_speed_mobile ? `${lead.website_speed_mobile}/100` : 'N/A'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Desktop and Mobile Performance Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Desktop Performance */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-blue-500" />
                Desktop Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center mb-6">
                <PerformanceMeter
                  score={lead.website_speed_web || lead.web_speed}
                  type="web"
                  size="lg"
                />
              </div>
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">Performance Metrics</p>
                {renderMetricsRow(desktopMetrics)}
              </div>
            </CardContent>
          </Card>

          {/* Mobile Performance */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-orange-500" />
                Mobile Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center mb-6">
                <PerformanceMeter
                  score={lead.website_speed_mobile || lead.mobile_speed}
                  type="mobile"
                  size="lg"
                />
              </div>
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-3">Performance Metrics</p>
                {renderMetricsRow(mobileMetrics)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Screenshots - Right after scores */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="w-5 h-5" />
              Screenshots
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Desktop PageSpeed</p>
                {lead.screenshot_url_web ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.screenshot_url_web || '', 'Desktop PageSpeed')}
                  >
                    <img src={lead.screenshot_url_web} alt="Desktop PageSpeed" className="object-cover w-full h-full" />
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

              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Mobile PageSpeed</p>
                {lead.screenshot_url_mobile ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.screenshot_url_mobile || '', 'Mobile PageSpeed')}
                  >
                    <img src={lead.screenshot_url_mobile} alt="Mobile PageSpeed" className="object-cover w-full h-full" />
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

              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Recommendations</p>
                {lead.recommendations_screenshot_url ? (
                  <div 
                    className="relative group aspect-video rounded-lg border bg-muted flex items-center justify-center overflow-hidden cursor-pointer"
                    onClick={() => openLightbox(lead.recommendations_screenshot_url || '', 'Performance Recommendations')}
                  >
                    <img src={lead.recommendations_screenshot_url} alt="Recommendations" className="object-cover w-full h-full" />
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

        {/* What Can We Fix Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-600">
              <AlertTriangle className="w-5 h-5" />
              What Can We Fix to Make Your Site Faster?
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {mobileRecommendations.length > 0 ? (
              <>
                {mobileRecommendations.map((rec) => (
                  <div key={rec.id} className="border rounded-lg p-4 bg-red-50/50 dark:bg-red-900/10 border-red-200 dark:border-red-800">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <h4 className="font-semibold text-sm">{rec.title}</h4>
                          <div className="flex flex-wrap gap-2 flex-shrink-0">
                            {rec.details?.overallSavingsMs && (
                              <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-100">
                                Est savings of {formatTime(rec.details.overallSavingsMs)}
                              </Badge>
                            )}
                            {rec.displayValue && (
                              <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
                                Could save {rec.displayValue}
                              </Badge>
                            )}
                            {rec.details?.overallSavingsBytes && (
                              <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200">
                                Could save {formatBytes(rec.details.overallSavingsBytes)}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{rec.description}</p>
                        <div className="flex gap-2 mt-2">
                          {rec.details?.overallSavingsMs && (
                            <Badge variant="secondary" className="text-xs">
                              Faster loading: {formatTime(rec.details.overallSavingsMs)}
                            </Badge>
                          )}
                          {rec.details?.overallSavingsMs && (
                            <Badge variant="secondary" className="text-xs">
                              Quicker display: {formatTime(rec.details.overallSavingsMs)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* What This Means for You */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-sm text-yellow-700 dark:text-yellow-300">What This Means for You</h4>
                      <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                        These improvements could make your website significantly faster, which means: better user experience, higher search engine rankings, and potentially more customers!
                      </p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No recommendations available. Run a speed test to get optimization suggestions.
              </p>
            )}
          </CardContent>
        </Card>

        {/* What's Taking the Most Time */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-500" />
              What's Taking the Most Time?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-muted-foreground">Total time your site is busy working</p>
              <span className="text-2xl font-bold text-blue-600">{formatTime(totalTiming)}</span>
            </div>
            {mobileTiming.length > 0 ? (
              <div className="space-y-0">
                {mobileTiming.map((item, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b last:border-0">
                    <span className="text-sm text-blue-600">{item.name}</span>
                    <span className="font-mono text-sm font-medium">{formatTime(item.duration)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No timing data available. Run a speed test to see performance breakdown.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Connection Speed to Different Servers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-green-500" />
              Connection Speed to Different Servers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-muted-foreground">Slowest connection time</p>
              <span className="text-2xl font-bold">{formatTime(mobileNetwork.slowest)}</span>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              This shows how long it takes to connect to different servers your website uses.
            </p>
            {mobileNetwork.items.length > 0 ? (
              <div className="space-y-0">
                {mobileNetwork.items.map((item, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b last:border-0">
                    <span className="text-sm text-blue-600">{item.url}</span>
                    <span className="font-mono text-sm font-medium">{formatTime(item.time)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                No network data available. Run a speed test to see connection speeds.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Website Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-500" />
              Website Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks Over50ms</p>
                <p className="text-2xl font-bold">{mobileStats.numTasksOver50ms}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks Over10ms</p>
                <p className="text-2xl font-bold">{mobileStats.numTasksOver10ms}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Total Requests</p>
                <p className="text-2xl font-bold">{mobileStats.numRequests}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks</p>
                <p className="text-2xl font-bold">{mobileStats.numTasks}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Total Size</p>
                <p className="text-xl font-bold">{mobileStats.totalByteWeight}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Max Rtt</p>
                <p className="text-xl font-bold">{mobileStats.maxRtt}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Script Files</p>
                <p className="text-2xl font-bold">{mobileStats.numScripts}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Total Task Time</p>
                <p className="text-xl font-bold">{mobileStats.totalTaskTime}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks Over25ms</p>
                <p className="text-2xl font-bold">{mobileStats.numTasksOver25ms}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Max Server Latency</p>
                <p className="text-xl font-bold">{mobileStats.maxServerLatency}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks Over500ms</p>
                <p className="text-2xl font-bold">{mobileStats.numTasksOver500ms}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Font Files</p>
                <p className="text-2xl font-bold">{mobileStats.numFonts}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Page Size</p>
                <p className="text-xl font-bold">{formatBytes(mobileStats.mainDocumentTransferSize)}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Style Files</p>
                <p className="text-2xl font-bold">{mobileStats.numStylesheets}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Num Tasks Over100ms</p>
                <p className="text-2xl font-bold">{mobileStats.numTasksOver100ms}</p>
              </div>
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Script Files</p>
                <p className="text-2xl font-bold">{mobileStats.numScripts}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <ScreenshotLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        imageUrl={lightboxImage.url}
        title={lightboxImage.title}
      />
    </DashboardLayout>
  );
};