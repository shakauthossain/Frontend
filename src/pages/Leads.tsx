import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Upload,
  Download,
  Search,
  Filter,
  MoreHorizontal,
  ExternalLink,
  RefreshCw,
  Play,
  Sparkles,
  FileDown,
} from "lucide-react";
import { CsvUploadDialog } from "@/components/CsvUploadDialog";
import { CsvDownloadDialog } from "@/components/CsvDownloadDialog";
import { GhlImportDialog } from "@/components/GhlImportDialog";
import { LeadFilterSheet, LeadFilters } from "@/components/LeadFilterSheet";
import { SkeletonTable } from "@/components/LoadingComponents";
import { startJobWithTracking } from "@/lib/taskTracker";
import { runSpeedTest, processBulkPunchlines, captureRecommendations } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PerformanceMeter } from "@/components/PerformanceMeter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getLeads } from "@/lib/api";

export default function LeadsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLeads, setSelectedLeads] = useState<number[]>([]);
  const [csvUploadOpen, setCsvUploadOpen] = useState(false);
  const [csvDownloadOpen, setCsvDownloadOpen] = useState(false);
  const [ghlImportOpen, setGhlImportOpen] = useState(false);
  const [downloadMode, setDownloadMode] = useState<"all" | "selected">("all");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [filters, setFilters] = useState<LeadFilters>({
    hasLinkedIn: null,
    performanceTier: [],
    speedRange: [0, 100],
    mailSent: null,
  });
  const { toast } = useToast();

  const { data: leadsData, isLoading, refetch } = useQuery({
    queryKey: ["leads", currentPage, pageSize, searchQuery],
    queryFn: () => getLeads(currentPage * pageSize, pageSize, searchQuery || undefined),
  });

  const leads = leadsData?.leads || [];
  const totalLeads = leadsData?.total || 0;
  const totalPages = leadsData?.total_pages || 0;

  const getPerformanceTier = (score?: number) => {
    if (!score) return null;
    if (score >= 90) return "good";
    if (score >= 50) return "moderate";
    return "poor";
  };

  const filteredLeads = leads?.filter((lead) => {
    // LinkedIn filter
    if (filters.hasLinkedIn !== null) {
      const hasLinkedIn = !!lead.linkedin_url;
      if (filters.hasLinkedIn !== hasLinkedIn) return false;
    }

    // Performance tier filter
    if (filters.performanceTier.length > 0) {
      const webSpeed = lead.website_speed_web || lead.web_speed || 0;
      const mobileSpeed = lead.website_speed_mobile || lead.mobile_speed || 0;
      const avgSpeed = (webSpeed + mobileSpeed) / 2;
      const tier = getPerformanceTier(avgSpeed);
      if (!tier || !filters.performanceTier.includes(tier)) return false;
    }

    // Speed range filter
    const webSpeed = lead.website_speed_web || lead.web_speed || 0;
    const mobileSpeed = lead.website_speed_mobile || lead.mobile_speed || 0;
    const avgSpeed = (webSpeed + mobileSpeed) / 2;
    if (avgSpeed < filters.speedRange[0] || avgSpeed > filters.speedRange[1]) {
      return false;
    }

    // Email status filter
    if (filters.mailSent !== null) {
      if (filters.mailSent !== lead.mail_sent) return false;
    }

    return true;
  });

  const toggleLeadSelection = (leadId: number) => {
    setSelectedLeads((prev) =>
      prev.includes(leadId)
        ? prev.filter((id) => id !== leadId)
        : [...prev, leadId]
    );
  };

  const toggleAllLeads = () => {
    if (selectedLeads.length === filteredLeads?.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filteredLeads?.map((lead) => lead.id) || []);
    }
  };

  const handleBulkSpeedTest = async () => {
    await startJobWithTracking(
      () => runSpeedTest(),
      {
        startTitle: "Speed Tests Started",
        startDescription: "Running speed tests for all leads in background...",
        successTitle: "Speed Tests Complete",
        successDescription: "All website speed tests completed successfully",
        errorTitle: "Speed Tests Failed",
        errorDescription: "Failed to complete speed tests",
        onComplete: () => refetch(),
      }
    );
  };

  const handleBulkPunchlines = async () => {
    await startJobWithTracking(
      () => processBulkPunchlines(),
      {
        startTitle: "Punchlines Processing Started",
        startDescription: "Generating punchlines for all leads in background...",
        successTitle: "Punchlines Complete",
        successDescription: "Punchlines generated for all leads successfully",
        errorTitle: "Punchlines Failed",
        errorDescription: "Failed to generate punchlines",
        onComplete: () => refetch(),
      }
    );
  };

  const handleRefreshSpeed = async (leadId: number) => {
    await startJobWithTracking(
      () => runSpeedTest(leadId),
      {
        startTitle: "Speed Test Started",
        startDescription: `Running speed test for lead ${leadId}...`,
        successTitle: "Speed Test Complete",
        successDescription: "Speed test completed successfully",
        errorTitle: "Speed Test Failed",
        errorDescription: "Failed to complete speed test",
        onComplete: () => refetch(),
      }
    );
  };

  const handleCaptureRecommendations = async (leadId: number) => {
    try {
      toast({
        title: "Capturing Recommendations",
        description: "Taking screenshot of performance recommendations...",
      });
      
      await captureRecommendations(leadId);
      
      toast({
        title: "Recommendations Captured",
        description: "Screenshot saved successfully",
      });
      
      refetch();
    } catch (error) {
      toast({
        title: "Capture Failed",
        description: error instanceof Error ? error.message : "Failed to capture recommendations",
        variant: "destructive",
      });
    }
  };

  const handleResetFilters = () => {
    setFilters({
      hasLinkedIn: null,
      performanceTier: [],
      speedRange: [0, 100],
      mailSent: null,
    });
  };

  return (
    <DashboardLayout title="Leads">
      <div className="space-y-6">
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="gradient" className="gap-2">
                  <Upload className="w-4 h-4" />
                  Import Leads
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setCsvUploadOpen(true)}>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setGhlImportOpen(true)}>
                  <Download className="w-4 h-4 mr-2" />
                  Import from GoHighLevel
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button 
              variant="outline" 
              className="gap-2"
              onClick={() => {
                setDownloadMode("all");
                setCsvDownloadOpen(true);
              }}
            >
              <Download className="w-4 h-4" />
              Export All
            </Button>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search leads..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-64"
              />
            </div>
            <LeadFilterSheet
              filters={filters}
              onFiltersChange={setFilters}
              onReset={handleResetFilters}
            />
          </div>
        </div>

        {/* Bulk actions */}
        {selectedLeads.length > 0 && (
          <Card className="border-primary/50 bg-primary/5">
            <CardContent className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium">
                  {selectedLeads.length} leads selected
                </span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => {
                    setDownloadMode("selected");
                    setCsvDownloadOpen(true);
                  }}
                >
                  <Download className="w-4 h-4" />
                  Export Selected
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={handleBulkSpeedTest}
                >
                  <Play className="w-4 h-4" />
                  Run Speed Tests
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={handleBulkPunchlines}
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Emails
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedLeads([])}
                >
                  Clear Selection
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Leads Table */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              All Leads
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={
                          filteredLeads?.length
                            ? selectedLeads.length === filteredLeads.length
                            : false
                        }
                        onCheckedChange={toggleAllLeads}
                      />
                    </TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead className="text-center">Performance</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Skeleton className="h-4 w-4 animate-pulse" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-32 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-40 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-28 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-24 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-10 w-24 mx-auto animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-6 w-16 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-8 w-8 animate-pulse" style={{ animationDelay: `${i * 50}ms` }} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : filteredLeads?.length ? (
                    filteredLeads.map((lead) => {
                      // Get full name from either first_name/last_name or contact_name
                      const getDisplayName = () => {
                        if (lead.first_name || lead.last_name) {
                          return `${lead.first_name || ''} ${lead.last_name || ''}`.trim();
                        }
                        return lead.contact_name || '-';
                      };

                      return (
                      <TableRow key={lead.id} className="group">
                        <TableCell>
                          <Checkbox
                            checked={selectedLeads.includes(lead.id)}
                            onCheckedChange={() => toggleLeadSelection(lead.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">
                            {getDisplayName()}
                          </div>
                        </TableCell>
                        <TableCell>
                          <a
                            href={`mailto:${lead.email}`}
                            className="text-primary hover:underline"
                          >
                            {lead.email}
                          </a>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {lead.company || '-'}
                            {lead.website_url && (
                              <a
                                href={lead.website_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-primary"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {lead.title || '-'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            <PerformanceMeter
                              score={lead.website_speed_web || lead.web_speed}
                              type="web"
                              size="sm"
                              showLabel={false}
                            />
                            <PerformanceMeter
                              score={lead.website_speed_mobile || lead.mobile_speed}
                              type="mobile"
                              size="sm"
                              showLabel={false}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          {lead.mail_sent ? (
                            <Badge variant="default" className="bg-success">
                              Sent
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Pending</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link to={`/speed/${lead.id}`}>
                                  View Details
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link to={`/mail/${lead.id}`}>
                                  Generate Email
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleRefreshSpeed(lead.id)}>
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Refresh Speed Test
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleCaptureRecommendations(lead.id)}>
                                <FileDown className="w-4 h-4 mr-2" />
                                Capture Recommendations
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                setSelectedLeads([lead.id]);
                                setDownloadMode("selected");
                                setCsvDownloadOpen(true);
                              }}>
                                <Download className="w-4 h-4 mr-2" />
                                Export Lead
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12">
                        <div className="flex flex-col items-center gap-3">
                          <Users className="w-12 h-12 text-muted-foreground/50" />
                          <div>
                            <p className="font-medium">No leads found</p>
                            <p className="text-sm text-muted-foreground">
                              Import leads to get started
                            </p>
                          </div>
                          <Button variant="gradient" className="mt-2">
                            <Upload className="w-4 h-4 mr-2" />
                            Import Leads
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {leads && leads.length > 0 && (
              <div className="flex items-center justify-between px-4 py-3 border-t">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Rows per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(0);
                    }}
                    className="h-8 rounded-md border border-input bg-background px-3 py-1 text-sm"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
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
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <CsvUploadDialog 
        open={csvUploadOpen} 
        onOpenChange={setCsvUploadOpen}
        onUploadComplete={() => refetch()}
      />
      <CsvDownloadDialog 
        open={csvDownloadOpen} 
        onOpenChange={setCsvDownloadOpen}
        selectedLeadIds={selectedLeads}
        mode={downloadMode}
      />
      <GhlImportDialog 
        open={ghlImportOpen} 
        onOpenChange={setGhlImportOpen}
        onImportComplete={() => refetch()}
      />
    </DashboardLayout>
  );
}
