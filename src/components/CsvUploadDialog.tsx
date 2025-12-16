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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { uploadCSV } from "@/lib/api";
import { ProgressBar, LoadingSpinner } from "@/components/LoadingComponents";

interface CsvUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete?: () => void;
}

interface ColumnMapping {
  csvColumn: string;
  dbField: string;
}

const dbFields = [
  { value: "first_name", label: "First Name" },
  { value: "last_name", label: "Last Name" },
  { value: "email", label: "Email" },
  { value: "title", label: "Title" },
  { value: "company", label: "Company" },
  { value: "website_url", label: "Website URL" },
  { value: "linkedin_url", label: "LinkedIn URL" },
  { value: "skip", label: "Skip Column" },
];

export function CsvUploadDialog({
  open,
  onOpenChange,
  onUploadComplete,
}: CsvUploadDialogProps) {
  const [step, setStep] = useState<"select" | "map" | "uploading" | "results">("select");
  const [file, setFile] = useState<File | null>(null);
  const [csvColumns, setCsvColumns] = useState<string[]>([]);
  const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([]);
  const [uploadResults, setUploadResults] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file",
        variant: "destructive",
      });
      return;
    }

    setFile(selectedFile);

    // Parse CSV headers
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n");
      if (lines.length > 0) {
        const headers = lines[0]
          .split(",")
          .map((h) => h.trim().replace(/"/g, ""));
        setCsvColumns(headers);

        // Auto-detect common column mappings
        const mappings = headers.map((col) => {
          const lowerCol = col.toLowerCase();
          let dbField = "skip";

          if (lowerCol.includes("first") && lowerCol.includes("name")) {
            dbField = "first_name";
          } else if (lowerCol.includes("last") && lowerCol.includes("name")) {
            dbField = "last_name";
          } else if (lowerCol.includes("email")) {
            dbField = "email";
          } else if (lowerCol.includes("title") || lowerCol.includes("position")) {
            dbField = "title";
          } else if (lowerCol.includes("company") || lowerCol.includes("organization")) {
            dbField = "company";
          } else if (lowerCol.includes("website") || lowerCol.includes("url")) {
            dbField = "website_url";
          } else if (lowerCol.includes("linkedin")) {
            dbField = "linkedin_url";
          }

          return { csvColumn: col, dbField };
        });

        setColumnMappings(mappings);
        setStep("map");
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleMappingChange = (index: number, dbField: string) => {
    const newMappings = [...columnMappings];
    newMappings[index].dbField = dbField;
    setColumnMappings(newMappings);
  };

  const handleUpload = async () => {
    if (!file) return;

    setStep("uploading");
    setUploadProgress(0);

    try {
      // Transform mappings to the required format
      const mapping: Record<string, string> = {};
      columnMappings.forEach(({ csvColumn, dbField }) => {
        if (dbField !== "skip") {
          mapping[dbField] = csvColumn;
        }
      });

      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const result = await uploadCSV(file, mapping);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      setUploadResults(result);
      
      setTimeout(() => {
        setStep("results");
      }, 500);

      toast({
        title: "CSV Uploaded Successfully",
        description: `Created: ${result.created}, Updated: ${result.updated}`,
      });

      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload CSV",
        variant: "destructive",
      });
      setStep("map");
    }
  };

  const handleClose = () => {
    setStep("select");
    setFile(null);
    setCsvColumns([]);
    setColumnMappings([]);
    setUploadResults(null);
    setUploadProgress(0);
    onOpenChange(false);
  };

  const renderContent = () => {
    switch (step) {
      case "select":
        return (
          <div className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
              <FileSpreadsheet className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <Label htmlFor="csv-file" className="cursor-pointer">
                <div className="text-sm text-muted-foreground mb-2">
                  Click to browse or drag and drop
                </div>
                <div className="text-xs text-muted-foreground">CSV files only</div>
              </Label>
              <Input
                id="csv-file"
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        );

      case "map":
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Map your CSV columns to database fields. Columns marked as "Skip Column" will be
              ignored.
            </p>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {columnMappings.map((mapping, index) => (
                  <div key={index} className="grid grid-cols-2 gap-4 items-center">
                    <div>
                      <Label className="text-xs text-muted-foreground">CSV Column</Label>
                      <div className="font-medium text-sm mt-1">{mapping.csvColumn}</div>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Maps To</Label>
                      <Select
                        value={mapping.dbField}
                        onValueChange={(value) => handleMappingChange(index, value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {dbFields.map((field) => (
                            <SelectItem key={field.value} value={field.value}>
                              {field.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        );

      case "uploading":
        return (
          <div className="flex flex-col items-center justify-center py-12 space-y-6">
            <LoadingSpinner size="lg" />
            <div className="w-full max-w-md space-y-2">
              <p className="text-sm text-muted-foreground text-center">Uploading and processing CSV...</p>
              <ProgressBar progress={uploadProgress} color="primary" />
            </div>
          </div>
        );

      case "results":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-success/10 rounded-lg">
                <div className="flex items-center gap-2 text-success mb-1">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Created</span>
                </div>
                <p className="text-2xl font-bold">{uploadResults?.created || 0}</p>
              </div>
              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="flex items-center gap-2 text-primary mb-1">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Updated</span>
                </div>
                <p className="text-2xl font-bold">{uploadResults?.updated || 0}</p>
              </div>
            </div>

            {uploadResults?.errors && uploadResults.errors.length > 0 && (
              <div className="p-4 bg-destructive/10 rounded-lg">
                <div className="flex items-center gap-2 text-destructive mb-2">
                  <XCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">
                    {uploadResults.errors.length} Errors
                  </span>
                </div>
                <ScrollArea className="h-32">
                  <ul className="text-xs space-y-1">
                    {uploadResults.errors.slice(0, 10).map((error: any, i: number) => (
                      <li key={i} className="text-muted-foreground">
                        Row {error.row}: {error.reason}
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </div>
            )}

            <p className="text-sm text-muted-foreground text-center">
              Total rows processed: {uploadResults?.total_rows_processed || 0}
            </p>
          </div>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Import Leads from CSV
          </DialogTitle>
          <DialogDescription>
            {step === "select" && "Select a CSV file to import leads"}
            {step === "map" && "Map CSV columns to database fields"}
            {step === "uploading" && "Processing your file..."}
            {step === "results" && "Import completed"}
          </DialogDescription>
        </DialogHeader>

        {renderContent()}

        <DialogFooter>
          {step === "select" && (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          )}
          {step === "map" && (
            <>
              <Button variant="outline" onClick={() => setStep("select")}>
                Back
              </Button>
              <Button onClick={handleUpload} variant="gradient">
                Upload & Import
              </Button>
            </>
          )}
          {step === "results" && (
            <Button onClick={handleClose} variant="gradient">
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
