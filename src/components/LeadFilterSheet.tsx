import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Filter, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface LeadFilters {
  hasLinkedIn: boolean | null;
  performanceTier: string[];
  speedRange: [number, number];
  mailSent: boolean | null;
}

interface LeadFilterSheetProps {
  filters: LeadFilters;
  onFiltersChange: (filters: LeadFilters) => void;
  onReset: () => void;
}

export function LeadFilterSheet({
  filters,
  onFiltersChange,
  onReset,
}: LeadFilterSheetProps) {
  const [open, setOpen] = useState(false);

  const activeFilterCount = [
    filters.hasLinkedIn !== null,
    filters.performanceTier.length > 0,
    filters.speedRange[0] > 0 || filters.speedRange[1] < 100,
    filters.mailSent !== null,
  ].filter(Boolean).length;

  const handlePerformanceTierChange = (tier: string, checked: boolean) => {
    const newTiers = checked
      ? [...filters.performanceTier, tier]
      : filters.performanceTier.filter((t) => t !== tier);
    onFiltersChange({ ...filters, performanceTier: newTiers });
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <Filter className="w-4 h-4" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs bg-destructive text-destructive-foreground rounded-full">
              {activeFilterCount}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Filter Leads</SheetTitle>
          <SheetDescription>
            Refine your lead list with advanced filters
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 py-6">
          {/* LinkedIn Filter */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">LinkedIn Profile</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has-linkedin"
                  checked={filters.hasLinkedIn === true}
                  onCheckedChange={(checked) =>
                    onFiltersChange({
                      ...filters,
                      hasLinkedIn: checked ? true : null,
                    })
                  }
                />
                <Label htmlFor="has-linkedin" className="font-normal cursor-pointer">
                  Has LinkedIn URL
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="no-linkedin"
                  checked={filters.hasLinkedIn === false}
                  onCheckedChange={(checked) =>
                    onFiltersChange({
                      ...filters,
                      hasLinkedIn: checked ? false : null,
                    })
                  }
                />
                <Label htmlFor="no-linkedin" className="font-normal cursor-pointer">
                  No LinkedIn URL
                </Label>
              </div>
            </div>
          </div>

          {/* Performance Tier */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Performance Tier</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="tier-good"
                  checked={filters.performanceTier.includes("good")}
                  onCheckedChange={(checked) =>
                    handlePerformanceTierChange("good", checked as boolean)
                  }
                />
                <Label htmlFor="tier-good" className="font-normal cursor-pointer">
                  <span className="flex items-center gap-2">
                    Good (90-100)
                    <span className="inline-block w-3 h-3 rounded-full bg-success"></span>
                  </span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="tier-moderate"
                  checked={filters.performanceTier.includes("moderate")}
                  onCheckedChange={(checked) =>
                    handlePerformanceTierChange("moderate", checked as boolean)
                  }
                />
                <Label htmlFor="tier-moderate" className="font-normal cursor-pointer">
                  <span className="flex items-center gap-2">
                    Moderate (50-89)
                    <span className="inline-block w-3 h-3 rounded-full bg-warning"></span>
                  </span>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="tier-poor"
                  checked={filters.performanceTier.includes("poor")}
                  onCheckedChange={(checked) =>
                    handlePerformanceTierChange("poor", checked as boolean)
                  }
                />
                <Label htmlFor="tier-poor" className="font-normal cursor-pointer">
                  <span className="flex items-center gap-2">
                    Poor (0-49)
                    <span className="inline-block w-3 h-3 rounded-full bg-destructive"></span>
                  </span>
                </Label>
              </div>
            </div>
          </div>

          {/* Speed Range */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">
              Speed Score Range: {filters.speedRange[0]} - {filters.speedRange[1]}
            </Label>
            <Slider
              min={0}
              max={100}
              step={5}
              value={filters.speedRange}
              onValueChange={(value) =>
                onFiltersChange({ ...filters, speedRange: value as [number, number] })
              }
              className="w-full"
            />
          </div>

          {/* Email Status */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Email Status</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="mail-sent"
                  checked={filters.mailSent === true}
                  onCheckedChange={(checked) =>
                    onFiltersChange({
                      ...filters,
                      mailSent: checked ? true : null,
                    })
                  }
                />
                <Label htmlFor="mail-sent" className="font-normal cursor-pointer">
                  Email Sent
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="mail-pending"
                  checked={filters.mailSent === false}
                  onCheckedChange={(checked) =>
                    onFiltersChange({
                      ...filters,
                      mailSent: checked ? false : null,
                    })
                  }
                />
                <Label htmlFor="mail-pending" className="font-normal cursor-pointer">
                  Email Pending
                </Label>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button variant="outline" className="flex-1" onClick={onReset}>
              <X className="w-4 h-4 mr-2" />
              Reset Filters
            </Button>
            <Button variant="gradient" className="flex-1" onClick={() => setOpen(false)}>
              Apply Filters
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
