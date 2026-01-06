export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem("auth_token", token);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem("auth_token");
};

export const isAuthenticated = (): boolean => {
  return !!getAuthToken();
};

export const getAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

export const getFormAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return {
    "Content-Type": "application/x-www-form-urlencoded",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// API Response Types
export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterResponse {
  message: string;
}

export interface VerifyOTPResponse {
  message: string;
}

export interface Lead {
  id: number;
  company: string;
  website_url: string;
  email?: string;
  phone?: string;
  contact_name?: string;
  location?: string;
  industry?: string;
  notes?: string;
  website_speed_web?: number;
  website_speed_mobile?: number;
  screenshot_url_web?: string;
  screenshot_url_mobile?: string;
  recommendations_screenshot_url?: string;
  recommendations?: string;
  accessibility_score?: number;
  seo_score?: number;
  best_practices_score?: number;
  subject_line?: string;
  generated_mail?: string;
  mail_sent?: boolean;
  punchlines?: string;
  conversation_id?: string;
  created_at?: string;
  updated_at?: string;
  // Legacy fields for backwards compatibility
  first_name?: string;
  last_name?: string;
  title?: string;
  linkedin_url?: string;
  punchline1?: string;
  punchline2?: string;
  punchline3?: string;
  pagespeed_metrics_mobile?: string; // JSON string
  pagespeed_metrics_desktop?: string; // JSON string
  web_speed?: number;
  mobile_speed?: number;
}

export interface LeadListResponse {
  leads: Lead[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface UserProfile {
  user_id: number;
  username: string;
  full_name: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
}

export interface TaskStatus {
  task_id: string;
  task_type: string;
  status: "pending" | "started" | "success" | "failure" | "retry" | "revoked";
  progress: number;
  current_step?: string;
  total_items?: number;
  processed_items?: number;
  result?: string;
  error?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

// API Functions
export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username, password }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(error.detail || "Login failed");
  }

  return response.json();
}

export async function register(data: {
  username: string;
  full_name: string;
  email: string;
  phone?: string;
  company?: string;
  position?: string;
  password: string;
  confirm_password: string;
}): Promise<RegisterResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Registration failed" }));
    throw new Error(error.detail || "Registration failed");
  }

  return response.json();
}

export async function verifyOTP(email: string, otp: string): Promise<VerifyOTPResponse> {
  const response = await fetch(`${API_BASE_URL}/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "OTP verification failed" }));
    throw new Error(error.detail || "OTP verification failed");
  }

  return response.json();
}

export async function resendOTP(email: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to resend OTP" }));
    throw new Error(error.detail || "Failed to resend OTP");
  }

  return response.json();
}

export async function getLeads(skip = 0, limit = 10, search?: string): Promise<LeadListResponse> {
  // Convert skip/limit to page/page_size (backend uses 1-indexed pages)
  const page = Math.floor(skip / limit) + 1;
  const page_size = limit;
  
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: page_size.toString(),
  });
  
  if (search) {
    params.append('search', search);
  }

  const response = await fetch(`${API_BASE_URL}/leads?${params.toString()}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeAuthToken();
      window.location.href = "/login";
    }
    throw new Error("Failed to fetch leads");
  }

  return response.json();
}

export async function getLead(leadId: number): Promise<Lead> {
  const response = await fetch(`${API_BASE_URL}/leads/${leadId}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeAuthToken();
      window.location.href = "/login";
    }
    if (response.status === 404) {
      throw new Error("Lead not found");
    }
    throw new Error("Failed to fetch lead");
  }

  return response.json();
}

export interface LeadStatistics {
  total_leads: number;
  leads_with_speed_test: number;
  leads_with_mail_sent: number;
  average_web_speed?: number;
  average_mobile_speed?: number;
  performance_distribution: {
    good?: number;
    needs_work?: number;
    poor?: number;
  };
  leads_by_industry: Record<string, number>;
  recent_additions: number;
}

export async function getLeadStatistics(): Promise<LeadStatistics> {
  const response = await fetch(`${API_BASE_URL}/leads/statistics`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeAuthToken();
      window.location.href = "/login";
    }
    throw new Error("Failed to fetch lead statistics");
  }

  return response.json();
}

export async function getProfile(): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeAuthToken();
      window.location.href = "/login";
    }
    throw new Error("Failed to fetch profile");
  }

  return response.json();
}

export async function updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    if (response.status === 401) {
      removeAuthToken();
      window.location.href = "/login";
    }
    throw new Error("Failed to update profile");
  }

  return response.json();
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to change password" }));
    throw new Error(error.detail || "Failed to change password");
  }

  return response.json();
}

export async function runSpeedTest(leadId?: number): Promise<{ task_id: string }> {
  const url = leadId ? `${API_BASE_URL}/speedtest/${leadId}` : `${API_BASE_URL}/speedtest`;
  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to start speed test");
  }

  return response.json();
}

export async function runBulkSpeedTest(untestedOnly: boolean = false): Promise<{ task_id: string; total_leads?: number; message?: string }> {
  const url = `${API_BASE_URL}/speedtest?untested_only=${untestedOnly}`;
  const response = await fetch(url, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to start bulk speed test");
  }

  return response.json();
}

export async function getTaskStatus(taskId: string): Promise<TaskStatus> {
  const response = await fetch(`${API_BASE_URL}/task-status/${taskId}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to get task status");
  }

  return response.json();
}

export async function generateEmail(leadId: number): Promise<{ subject: string; body: string; lead_id: number }> {
  const response = await fetch(`${API_BASE_URL}/emails/generate/${leadId}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to generate email" }));
    throw new Error(error.detail || "Failed to generate email");
  }

  return response.json();
}

export async function sendEmail(leadId: number, emailBody: string, subject?: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/emails/send/${leadId}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ email_body: emailBody, subject }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to send email" }));
    throw new Error(error.detail || "Failed to send email");
  }

  return response.json();
}

export async function getPunchlines(leadId: number): Promise<{ punchline1: string; punchline2: string; punchline3: string }> {
  const response = await fetch(`${API_BASE_URL}/punchlines/${leadId}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Failed to get punchlines" }));
    throw new Error(error.detail || "Failed to get punchlines");
  }

  return response.json();
}

export async function processPunchlines(leadId: number): Promise<{ task_id: string }> {
  const response = await fetch(`${API_BASE_URL}/process-punchlines/${leadId}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to process punchlines");
  }

  return response.json();
}

export async function uploadCSV(file: File, mapping: Record<string, string>): Promise<{ message: string; created: number; updated: number }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("mapping", JSON.stringify(mapping));

  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/upload-csv`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload CSV");
  }

  return response.json();
}

export async function downloadCSV(ids: number[], columns: string[]): Promise<Blob> {
  const idsParam = ids.length > 0 ? ids.join(",") : "";
  const columnsParam = columns.join(",");
  const url = `${API_BASE_URL}/leads/download-csv?ids=${idsParam}&columns=${columnsParam}`;
  
  // console.log("[Frontend] Downloading CSV with:", {
  //   ids: idsParam,
  //   columns: columnsParam,
  //   url,
  //   headers: getAuthHeaders()
  // });
  
  const response = await fetch(url, { headers: getAuthHeaders() });

  // console.log("[Frontend] Response status:", response.status);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error("[Frontend] Download failed:", errorText);
    throw new Error("Failed to download CSV");
  }

  return response.blob();
}

export async function processBulkPunchlines(): Promise<{ task_id: string; message: string }> {
  const response = await fetch(`${API_BASE_URL}/process-punchlines`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to start bulk punchline processing");
  }

  return response.json();
}

export async function importFromGoHighLevel(perPage: number = 20): Promise<Lead[]> {
  const response = await fetch(`${API_BASE_URL}/import/gohighlevel?per_page=${perPage}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to import leads from GoHighLevel");
  }

  return response.json();
}

export async function captureRecommendations(leadId: number): Promise<{ success: boolean; recommendations_screenshot_url?: string }> {
  const response = await fetch(`${API_BASE_URL}/capture-recommendations/${leadId}`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to capture recommendations");
  }

  return response.json();
}

export async function captureAllRecommendations(): Promise<{ task_id: string; message: string }> {
  const response = await fetch(`${API_BASE_URL}/capture-recommendations-all`, {
    method: "POST",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to start bulk recommendations capture");
  }

  return response.json();
}

export async function getConversation(conversationId: string): Promise<{
  messages: Array<{ body: string; type: string; date_added: string }>;
  lead?: Lead;
}> {
  const response = await fetch(`${API_BASE_URL}/emails/${conversationId}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch conversation");
  }

  return response.json();
}

export async function regenerateEmail(data: {
  contact_id: number;
  conversation_id?: string;
  previous_messages?: Array<{ sender: string; content: string }>;
}): Promise<{ regenerated_email: string }> {
  const response = await fetch(`${API_BASE_URL}/emails/regenerate`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Failed to regenerate email");
  }

  return response.json();
}
