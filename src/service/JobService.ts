import APIResponse from "@/models/APIResponse/APIResponse";
import APIService from "./APIService";

export interface JobStatus {
  job_id: string | null;
  job_type: "averaging" | "evaluation" | string | null;
  status: "idle" | "running" | "completed" | "failed" | string;
  progress: number;
  message: string;
  started_at?: number | null;
  finished_at?: number | null;
  error?: string | null;
}

const JobService = {
  async getJobStatus(): Promise<JobStatus | null> {
    try {
      const response = await APIService.get<APIResponse<JobStatus>>("/jobs/status");
      return response.data.data ?? null;
    } catch {
      return null;
    }
  },
};

export default JobService;
