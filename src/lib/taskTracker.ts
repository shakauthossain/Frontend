import { toast } from "@/hooks/use-toast";
import { getTaskStatus, TaskStatus } from "./api";

interface JobTrackingOptions {
  startTitle: string;
  startDescription: string;
  successTitle: string;
  successDescription: string;
  errorTitle: string;
  errorDescription: string;
  onComplete?: () => void;
  onError?: (error: Error) => void;
  pollInterval?: number;
  maxAttempts?: number;
}

/**
 * Start a background job and track its progress with toast notifications
 */
export async function startJobWithTracking(
  jobFunction: () => Promise<{ task_id: string; message?: string }>,
  options: JobTrackingOptions
): Promise<void> {
  const {
    startTitle,
    startDescription,
    successTitle,
    successDescription,
    errorTitle,
    errorDescription,
    onComplete,
    onError,
    pollInterval = 3000,
    maxAttempts = 100,
  } = options;

  // Show start notification
  toast({
    title: startTitle,
    description: startDescription,
  });

  try {
    const response = await jobFunction();

    // If response contains task_id, start polling for job status
    if (response.task_id) {
      await pollJobStatus(response.task_id, {
        successTitle,
        successDescription,
        errorTitle,
        errorDescription,
        onComplete,
        onError,
        pollInterval,
        maxAttempts,
      });
    } else {
      // Immediate completion (fallback for non-celery endpoints)
      toast({
        title: successTitle,
        description: response.message || successDescription,
      });

      if (onComplete) {
        onComplete();
      }
    }
  } catch (error) {
    console.error("Job start error:", error);
    toast({
      title: errorTitle,
      description: error instanceof Error ? error.message : errorDescription,
      variant: "destructive",
    });

    if (onError) {
      onError(error instanceof Error ? error : new Error("Unknown error"));
    }
  }
}

/**
 * Poll a Celery task status until completion
 */
async function pollJobStatus(
  taskId: string,
  options: {
    successTitle: string;
    successDescription: string;
    errorTitle: string;
    errorDescription: string;
    onComplete?: () => void;
    onError?: (error: Error) => void;
    pollInterval: number;
    maxAttempts: number;
  }
): Promise<void> {
  const {
    successTitle,
    successDescription,
    errorTitle,
    errorDescription,
    onComplete,
    onError,
    pollInterval,
    maxAttempts,
  } = options;

  let attempts = 0;

  const checkStatus = async (): Promise<boolean> => {
    attempts++;

    if (attempts > maxAttempts) {
      const error = new Error("Task polling timeout - maximum attempts reached");
      toast({
        title: errorTitle,
        description: "Task is taking longer than expected. Please refresh to check status.",
        variant: "destructive",
      });

      if (onError) {
        onError(error);
      }
      return true; // Stop polling
    }

    try {
      const status: TaskStatus = await getTaskStatus(taskId);

      if (status.status === "success") {
        toast({
          title: successTitle,
          description: successDescription,
        });

        if (onComplete) {
          setTimeout(onComplete, 500); // Small delay to ensure UI updates
        }
        return true; // Stop polling
      } else if (status.status === "failure") {
        const error = new Error(
          typeof status.result === "string" ? status.result : "Task failed"
        );

        toast({
          title: errorTitle,
          description: error.message,
          variant: "destructive",
        });

        if (onError) {
          onError(error);
        }
        return true; // Stop polling
      }

      // Status is PENDING or other - continue polling
      return false;
    } catch (error) {
      console.error("Error checking task status:", error);

      // Only show error and stop if we've tried multiple times
      if (attempts >= 3) {
        toast({
          title: errorTitle,
          description: "Failed to check task status. Please refresh the page.",
          variant: "destructive",
        });

        if (onError) {
          onError(error instanceof Error ? error : new Error("Unknown error"));
        }
        return true; // Stop polling
      }

      return false; // Continue polling
    }
  };

  // Start polling
  const poll = async () => {
    const shouldStop = await checkStatus();
    if (!shouldStop) {
      setTimeout(poll, pollInterval);
    }
  };

  // Start first check
  poll();
}

/**
 * Track multiple jobs in parallel
 */
export async function trackMultipleJobs(
  jobs: Array<{
    jobFunction: () => Promise<{ task_id: string; message?: string }>;
    options: JobTrackingOptions;
  }>
): Promise<void> {
  await Promise.all(
    jobs.map((job) => startJobWithTracking(job.jobFunction, job.options))
  );
}
