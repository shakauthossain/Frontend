import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Gauge,
  Play,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Monitor,
  Smartphone,
  Search,
  Filter,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { getLeads, getLeadStatistics, Lead, runBulkSpeedTest, runSpeedTest, getTaskStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

export default function SpeedAnalysisPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSpeed, setFilterSpeed] = useState<"all" | "good" | "needs-work" | "poor">("all");
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [statsExpanded, setStatsExpanded] = useState(false);
  const [pollingLeadIds, setPollingLeadIds] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(24); // 24 cards per page for nice grid layout
  const { toast } = useToast();

  const { data: leadsData, isLoading, refetch } = useQuery({
    queryKey: ["leads", currentPage, pageSize, searchQuery],
    queryFn: () => getLeads(currentPage * pageSize, pageSize, searchQuery || undefined),
    refetchInterval: pollingLeadIds.size > 0 ? 5000 : false, // Poll every 5s if any tests running
  });

  const { data: statsData } = useQuery({
    queryKey: ["lead-statistics"],
    queryFn: getLeadStatistics,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const leads = leadsData?.leads || [];
  const totalLeads = leadsData?.total || 0;
  const totalPages = leadsData?.total_pages || 0;

  const handleRunAllSpeedTests = async () => {
    setIsRunningTests(true);
    try {
      const result = await runBulkSpeedTest(false);
      toast({
        title: "Speed Tests Started",
        description: result.message || `Speed test queued for ${result.total_leads || 'all'} leads. This may take several minutes.`,
      });
      // Optionally poll for task status or refresh after delay
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start speed tests",
        variant: "destructive",
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleRefreshUntested = async () => {
    setIsRunningTests(true);
    try {
      const result = await runBulkSpeedTest(true);
      toast({
        title: "Speed Tests Started",
        description: result.message || `Speed test queued for ${result.total_leads || 'untested'} leads. This may take several minutes.`,
      });
      // Optionally poll for task status or refresh after delay
      setTimeout(() => {
        refetch();
      }, 5000);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start speed tests",
        variant: "destructive",
      });
    } finally {
      setIsRunningTests(false);
    }
  };

  const startPollingForLead = (leadId: number) => {
    setPollingLeadIds(prev => new Set(prev).add(leadId));
    // Auto-stop polling after 3 minutes
    setTimeout(() => {
      stopPollingForLead(leadId);
    }, 180000);
  };

  const stopPollingForLead = (leadId: number) => {
    setPollingLeadIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(leadId);
      return newSet;
    });
  };

  const getSpeedCategory = (score: number | null) => {
    if (!score) return "untested";
    if (score >= 90) return "good";
    if (score >= 50) return "needs-work";
    return "poor";
  };

  // Filter by speed category only (search is handled server-side)
  const filteredLeads = leads?.filter((lead) => {
    if (filterSpeed === "all") return true;

    const webScore = lead.website_speed_web || lead.web_speed || 0;
    const webCategory = getSpeedCategory(webScore);

    return webCategory === filterSpeed;
  });

  // Calculate statistics - use API stats if available, otherwise calculate from loaded leads
  const stats = statsData || (leads
    ? {
        total_leads: leads.length,
        leads_with_speed_test: leads.filter((l) => (l.website_speed_web || l.web_speed) || (l.website_speed_mobile || l.mobile_speed)).length,
        average_web_speed: Math.round(
          leads.filter((l) => l.website_speed_web || l.web_speed).reduce((acc, l) => acc + (l.website_speed_web || l.web_speed || 0), 0) /
            (leads.filter((l) => l.website_speed_web || l.web_speed).length || 1)
        ),
        average_mobile_speed: Math.round(
          leads.filter((l) => l.website_speed_mobile || l.mobile_speed).reduce((acc, l) => acc + (l.website_speed_mobile || l.mobile_speed || 0), 0) /
            (leads.filter((l) => l.website_speed_mobile || l.mobile_speed).length || 1)
        ),
        performance_distribution: {
          good: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) >= 90).length,
          needs_work: leads.filter(
            (l) =>
              ((l.website_speed_web || l.web_speed) ?? 0) >= 50 && ((l.website_speed_web || l.web_speed) ?? 0) < 90
          ).length,
          poor: leads.filter((l) => ((l.website_speed_web || l.web_speed) ?? 0) < 50 && ((l.website_speed_web || l.web_speed) ?? 0) > 0).length,
        },
      }
    : null);

  return (
    <DashboardLayout title="Speed Analysis">
      <div className="space-y-6">
        {/* Stats Overview - Collapsible on Mobile */}
        <div className="lg:hidden">
          <button
            onClick={() => setStatsExpanded(!statsExpanded)}
            className="w-full flex items-center justify-between p-4 bg-card border border-border rounded-lg hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Gauge className="w-5 h-5 text-primary" />
              <span className="font-semibold">Statistics Overview</span>
            </div>
            {statsExpanded ? (
              <ChevronUp className="w-5 h-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            )}
          </button>
          
          {statsExpanded && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-3">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Tested</p>
                      <div className="text-3xl font-bold">
                        {isLoading ? <Skeleton className="h-9 w-16" /> : stats?.leads_with_speed_test}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        of {totalLeads} leads
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Gauge className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Desktop</p>
                      <div className="text-3xl font-bold">
                        {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_web_speed || 0)}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Monitor className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">PageSpeed</span>
                      </div>
                    </div>
                    <PerformanceMeter score={Math.round(stats?.average_web_speed || 0)} type="web" size="md" showLabel={false} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Avg Mobile</p>
                      <div className="text-3xl font-bold">
                        {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_mobile_speed || 0)}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        <Smartphone className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">PageSpeed</span>
                      </div>
                    </div>
                    <PerformanceMeter score={Math.round(stats?.average_mobile_speed || 0)} type="mobile" size="md" showLabel={false} />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Distribution</p>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-success" />
                          Good (90+)
                        </span>
                        <span className="font-medium">{stats?.performance_distribution?.good || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-warning" />
                          Needs Work
                        </span>
                        <span className="font-medium">{stats?.performance_distribution?.needs_work || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-destructive" />
                          Poor
                        </span>
                        <span className="font-medium">{stats?.performance_distribution?.poor || 0}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Stats Overview - Always visible on Desktop */}
        <div className="hidden lg:grid grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Tested</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : stats?.leads_with_speed_test}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    of {totalLeads} leads
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Gauge className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Desktop</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_web_speed || 0)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Monitor className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">PageSpeed</span>
                  </div>
                </div>
                <PerformanceMeter score={Math.round(stats?.average_web_speed || 0)} type="web" size="md" showLabel={false} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Mobile</p>
                  <div className="text-3xl font-bold">
                    {isLoading ? <Skeleton className="h-9 w-16" /> : Math.round(stats?.average_mobile_speed || 0)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Smartphone className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">PageSpeed</span>
                  </div>
                </div>
                <PerformanceMeter score={Math.round(stats?.average_mobile_speed || 0)} type="mobile" size="md" showLabel={false} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Distribution</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-success" />
                      Good (90+)
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.good || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-warning" />
                      Needs Work
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.needs_work || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-destructive" />
                      Poor
                    </span>
                    <span className="font-medium">{stats?.performance_distribution?.poor || 0}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap gap-2">
            <Button 
              variant="gradient" 
              className="gap-2" 
              onClick={handleRunAllSpeedTests}
              disabled={isRunningTests}
            >
              {isRunningTests ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Tests...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Run All Speed Tests
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              className="gap-2" 
              onClick={handleRefreshUntested}
              disabled={isRunningTests}
            >
              {isRunningTests ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running Tests...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Refresh Untested
                </>
              )}
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search by name or website..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(0); // Reset to first page on search
                }}
                className="pl-9 w-full sm:w-64 md:w-72"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
              {(["all", "good", "needs-work", "poor"] as const).map((filter) => (
                <Button
                  key={filter}
                  variant={filterSpeed === filter ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterSpeed(filter)}
                  className="whitespace-nowrap flex-shrink-0"
                >
                  {filter === "all" ? "All" : filter === "good" ? "Good" : filter === "needs-work" ? "Needs Work" : "Poor"}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Speed Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {isLoading ? (
            Array.from({ length: 9 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-40 mb-2" />
                  <Skeleton className="h-4 w-32 mb-4" />
                  <div className="flex justify-center gap-6 mb-4">
                    <Skeleton className="h-20 w-20 rounded-full" />
                    <Skeleton className="h-20 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-8 w-full" />
                </CardContent>
              </Card>
            ))
          ) : filteredLeads?.length ? (
            filteredLeads.map((lead) => (
              <SpeedCard 
                key={lead.id} 
                lead={lead} 
                startPolling={() => startPollingForLead(lead.id)}
                stopPolling={() => stopPollingForLead(lead.id)}
                isPolling={pollingLeadIds.has(lead.id)}
              />
            ))
          ) : (
            <div className="col-span-full">
              <Card>
                <CardContent className="py-12 text-center">
                  <Gauge className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
                  <p className="font-medium">No speed tests found</p>
                  <p className="text-sm text-muted-foreground">
                    Run speed tests on your leads to see results here
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!isLoading && leads && leads.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Cards per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(0);
                    }}
                    className="h-8 rounded-md border border-input bg-background px-3 py-1 text-sm"
                  >
                    <option value={12}>12</option>
                    <option value={24}>24</option>
                    <option value={48}>48</option>
                    <option value={96}>96</option>
                  </select>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage + 1} of {totalPages} ({totalLeads} total leads)
                  </span>
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                      disabled={currentPage === 0}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage >= totalPages - 1}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

function SpeedCard({ 
  lead, 
  startPolling, 
  stopPolling, 
  isPolling 
}: { 
  lead: Lead;
  startPolling: () => void;
  stopPolling: () => void;
  isPolling: boolean;
}) {
  const { toast } = useToast();
  const [taskId, setTaskId] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);
  // Track scores at the moment polling started (not the current lead scores)
  const [testStartScores, setTestStartScores] = useState({
    web: 0,
    mobile: 0,
  });
  
  const webScore = lead.website_speed_web || lead.web_speed || 0;
  const mobileScore = lead.website_speed_mobile || lead.mobile_speed || 0;
  const hasTests = webScore > 0 || mobileScore > 0;

  // Check task status periodically when polling
  useEffect(() => {
    if (isPolling && taskId) {
      const checkTaskStatus = async () => {
        try {
          const status = await getTaskStatus(taskId);
          
          // Check if task completed
          if (status.status === 'success' || status.status === 'failure') {
            // Parse result if available
            if (status.result) {
              try {
                const result = JSON.parse(status.result);
                
                // Check for errors in mobile or desktop tests
                if (result.results) {
                  const mobileError = result.results.mobile?.error;
                  const desktopError = result.results.desktop?.error;
                  
                  if (mobileError || desktopError) {
                    stopPolling();
                    setTaskId(null);
                    toast({
                      title: "Speed Test Completed with Errors",
                      description: mobileError || desktopError || "Some tests failed",
                      variant: "destructive",
                    });
                    return;
                  }
                }
              } catch (e) {
                // Ignore JSON parse errors
              }
            }
            
            // Check for task-level error
            if (status.error) {
              stopPolling();
              setTaskId(null);
              toast({
                title: "Speed Test Failed",
                description: status.error,
                variant: "destructive",
              });
            }
          }
        } catch (error) {
          // Ignore errors in task status check, will retry
        }
      };
      
      // Check immediately, then let the regular polling handle score updates
      checkTaskStatus();
    }
  }, [isPolling, taskId, pollCount, stopPolling, toast]);

  // Check if scores have been updated
  useEffect(() => {
    if (isPolling) {
      const hasMobileScore = lead.website_speed_mobile !== null && lead.website_speed_mobile !== undefined && lead.website_speed_mobile > 0;
      const hasDesktopScore = lead.website_speed_web !== null && lead.website_speed_web !== undefined && lead.website_speed_web > 0;
      
      // Check if scores changed from when the test started
      const mobileUpdated = hasMobileScore && mobileScore !== testStartScores.mobile;
      const desktopUpdated = hasDesktopScore && webScore !== testStartScores.web;
      
      // Determine if we should stop polling:
      // If we started with NO scores (fresh test), wait for both to appear
      // If we started WITH scores (refresh), wait for BOTH to update
      const startedWithScores = testStartScores.web > 0 || testStartScores.mobile > 0;
      
      let shouldStop = false;
      if (startedWithScores) {
        // Refresh case: BOTH must update
        shouldStop = mobileUpdated && desktopUpdated;
      } else {
        // New test case: BOTH must be present
        shouldStop = hasMobileScore && hasDesktopScore;
      }
      
      if (shouldStop) {
        stopPolling();
        setTaskId(null);
        toast({
          title: "Speed Test Complete",
          description: "Both mobile and desktop scores have been updated.",
        });
      }
      
      // Increment poll count for task status checks
      setPollCount(prev => prev + 1);
    }
  }, [lead, isPolling, webScore, mobileScore, testStartScores, stopPolling, toast]);

  const runSpeedTestMutation = useMutation({
    mutationFn: () => runSpeedTest(lead.id),
    onSuccess: (data) => {
      // Capture current scores at the moment test starts
      setTestStartScores({ 
        web: lead.website_speed_web || lead.web_speed || 0, 
        mobile: lead.website_speed_mobile || lead.mobile_speed || 0 
      });
      setTaskId(data.task_id);
      setPollCount(0);
      startPolling();
      toast({
        title: "Speed Test Started",
        description: "The speed test has been queued. Results will be available shortly.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to start speed test",
        variant: "destructive",
      });
    },
  });

  // Get the full name - try first_name/last_name, fallback to contact_name
  const getFullName = () => {
    if (lead.first_name || lead.last_name) {
      return `${lead.first_name || ''} ${lead.last_name || ''}`.trim();
    }
    if (lead.contact_name) {
      return lead.contact_name;
    }
    return "Unknown";
  };

  const displayName = getFullName();
  const displayTitle = displayName !== "Unknown" && lead.company 
    ? `${displayName} - ${lead.company}` 
    : lead.company || displayName;

  return (
    <Card className="overflow-hidden group hover:shadow-lg transition-shadow">
      <CardHeader className="pb-2 px-4 sm:px-6 pt-4 sm:pt-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <CardTitle className="text-sm sm:text-base truncate">
              {displayTitle}
            </CardTitle>
            {lead.website_url && (
              <a
                href={lead.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary hover:underline truncate block"
              >
                {lead.website_url.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>
          {hasTests && (
            <Badge
              variant={webScore >= 90 ? "default" : webScore >= 50 ? "secondary" : "destructive"}
              className={cn("flex-shrink-0", webScore >= 90 && "bg-success")}
            >
              {webScore >= 90 ? "Good" : webScore >= 50 ? "Needs Work" : "Poor"}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pb-4 px-4 sm:px-6">
        {hasTests ? (
          <>
            <div className="flex items-center justify-center gap-4 sm:gap-6 md:gap-8 py-3 sm:py-4">
              <div className="text-center">
                <PerformanceMeter score={webScore} type="web" size="md" />
              </div>
              <div className="text-center">
                <PerformanceMeter score={mobileScore} type="mobile" size="md" />
              </div>
            </div>

            {/* Additional Scores */}
            <div className="grid grid-cols-3 gap-1 sm:gap-2 mb-3 sm:mb-4">
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">SEO</p>
                <p className="font-semibold">{lead.seo_score || "-"}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">A11y</p>
                <p className="font-semibold">{lead.accessibility_score || "-"}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground">Best</p>
                <p className="font-semibold">{lead.best_practices_score || "-"}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm" className="flex-1 gap-1">
                <Link to={`/speed/${lead.id}`}>
                  <Eye className="w-4 h-4" />
                  Details
                </Link>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1"
                onClick={() => runSpeedTestMutation.mutate()}
                disabled={runSpeedTestMutation.isPending || isPolling}
              >
                <RefreshCw className={cn("w-4 h-4", (runSpeedTestMutation.isPending || isPolling) && "animate-spin")} />
              </Button>
            </div>
          </>
        ) : (
          <div className="py-6 text-center">
            <Gauge className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground mb-3">
              {isPolling ? "Waiting for results..." : "Not tested yet"}
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={() => runSpeedTestMutation.mutate()}
              disabled={runSpeedTestMutation.isPending || isPolling}
            >
              {runSpeedTestMutation.isPending || isPolling ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Run Speed Test
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
