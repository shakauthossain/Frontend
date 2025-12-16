import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Download, Loader2 } from "lucide-react";
import { downloadCSV, API_BASE_URL, getAuthHeaders } from "@/lib/api";

interface CsvDownloadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedLeadIds?: number[];
  mode?: "all" | "selected";
}

const availableColumns = [
  { value: "id", label: "ID" },
  { value: "first_name", label: "First Name" },
  { value: "last_name", label: "Last Name" },
  { value: "email", label: "Email" },
  { value: "title", label: "Title" },
  { value: "company", label: "Company" },
  { value: "website_url", label: "Website URL" },
  { value: "linkedin_url", label: "LinkedIn URL" },
  { value: "website_speed_web", label: "Web Speed" },
  { value: "website_speed_mobile", label: "Mobile Speed" },
  { value: "screenshot_url_web", label: "Web Screenshot URL" },
  { value: "screenshot_url_mobile", label: "Mobile Screenshot URL" },
  { value: "recommendations_screenshot_url", label: "Recommendations Screenshot URL" },
  { value: "accessibility_score", label: "Accessibility Score" },
  { value: "seo_score", label: "SEO Score" },
  { value: "best_practices_score", label: "Best Practices Score" },
  { value: "punchline1", label: "Punchline 1" },
  { value: "punchline2", label: "Punchline 2" },
  { value: "punchline3", label: "Punchline 3" },
  { value: "mail_sent", label: "Mail Sent" },
  { value: "generated_email", label: "Generated Email" },
  { value: "final_email", label: "Final Email" },
];

const defaultColumns = [
  "id",
  "first_name",
  "last_name",
  "email",
  "company",
  "title",
  "website_url",
  "linkedin_url",
  "website_speed_web",
  "website_speed_mobile",
];

export function CsvDownloadDialog({
  open,
  onOpenChange,
  selectedLeadIds = [],
  mode = "all",
}: CsvDownloadDialogProps) {
  const [selectedColumns, setSelectedColumns] = useState<string[]>(defaultColumns);
  const [downloading, setDownloading] = useState(false);
  const { toast } = useToast();

  const toggleColumn = (column: string) => {
    setSelectedColumns((prev) =>
      prev.includes(column) ? prev.filter((c) => c !== column) : [...prev, column]
    );
  };

  const selectAllColumns = () => {
    setSelectedColumns(availableColumns.map((col) => col.value));
  };

  const selectDefaultColumns = () => {
    setSelectedColumns(defaultColumns);
  };

  const handleDownload = async () => {
    if (selectedColumns.length === 0) {
      toast({
        title: "No Columns Selected",
        description: "Please select at least one column to export",
        variant: "destructive",
      });
      return;
    }

    setDownloading(true);

    try {
      let blob: Blob;

      if (mode === "selected" && selectedLeadIds.length > 0) {
        // Download selected leads
        const response = await fetch(`${API_BASE_URL}/download-csv-selected`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            lead_ids: selectedLeadIds,
            columns: selectedColumns.join(","),
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to download CSV");
        }

        blob = await response.blob();
      } else {
        // Download all leads
        blob = await downloadCSV([], selectedColumns);
      }

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `leads_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export Successful",
        description: `Downloaded ${mode === "selected" ? selectedLeadIds.length : "all"} leads`,
      });

      onOpenChange(false);
    } catch (error) {
      console.error("Download error:", error);
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : "Failed to download CSV",
        variant: "destructive",
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Leads to CSV
          </DialogTitle>
          <DialogDescription>
            {mode === "selected"
              ? `Exporting ${selectedLeadIds.length} selected lead${selectedLeadIds.length !== 1 ? "s" : ""}`
              : "Exporting all leads"}
            . Select the columns you want to include.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={selectAllColumns}>
              Select All
            </Button>
            <Button variant="outline" size="sm" onClick={selectDefaultColumns}>
              Select Default
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedColumns([])}
            >
              Clear All
            </Button>
          </div>

          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {availableColumns.map((column) => (
                <div
                  key={column.value}
                  className="flex items-center space-x-2 p-2 rounded hover:bg-muted/50"
                >
                  <Checkbox
                    id={column.value}
                    checked={selectedColumns.includes(column.value)}
                    onCheckedChange={() => toggleColumn(column.value)}
                  />
                  <Label
                    htmlFor={column.value}
                    className="text-sm cursor-pointer flex-1"
                  >
                    {column.label}
                  </Label>
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="text-sm text-muted-foreground">
            {selectedColumns.length} column{selectedColumns.length !== 1 ? "s" : ""} selected
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={downloading}>
            Cancel
          </Button>
          <Button onClick={handleDownload} disabled={downloading} variant="gradient">
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
