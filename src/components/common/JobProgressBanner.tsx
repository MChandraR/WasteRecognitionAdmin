'use client';

import { Badge, Group, Progress, Text } from "@mantine/core";
import { JobStatus } from "@/service/JobService";

export default function JobProgressBanner({ job }: { job: JobStatus | null }) {
  if (!job || job.status === "idle") return null;

  const color =
    job.status === "running"
      ? "blue"
      : job.status === "completed"
      ? "green"
      : "red";

  return (
    <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
      <Group justify="space-between" mb={6}>
        <Group gap="xs">
          <Badge color={color} variant="light">
            {job.job_type || "job"} • {job.status}
          </Badge>
          <Text size="sm" fw={500}>
            {job.message}
          </Text>
        </Group>
        <Text size="sm" fw={600} c={color}>
          {job.progress}%
        </Text>
      </Group>
      <Progress
        value={job.progress}
        color={color}
        animated={job.status === "running"}
        striped={job.status === "running"}
        size="md"
        radius="xl"
      />
    </div>
  );
}
