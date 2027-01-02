'use client';

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Accordion,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
  useMantineColorScheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Scenario } from "@/models/domain/Scenario";
import { TrainingModel } from "@/models/domain/TrainingModel";
import ModelEvaluation from "@/models/domain/ModelEvaluation";
import ScenarioService from "@/service/ScenarioService";
import TrainingSessionService from "@/service/TrainingSessionService";
import ModelEvaluationService from "@/service/ModelEvaluationService";
import { formatTimestamp } from "@/util/DateUtil";

function computeAccuracyFromMatrix(matrix: number[][]): number {
  if (!matrix || matrix.length === 0) return 0;
  let correct = 0;
  let total = 0;
  for (let i = 0; i < matrix.length; i++) {
    for (let j = 0; j < matrix[i].length; j++) {
      total += matrix[i][j];
      if (i === j) correct += matrix[i][j];
    }
  }
  return total === 0 ? 0 : correct / total;
}

function computeMacroMetrics(matrix: number[][]) {
  if (!matrix || matrix.length === 0 || matrix[0].length === 0) {
    return { precision: 0, recall: 0, f1: 0 };
  }
  const n = matrix.length;
  let totalPrecision = 0;
  let totalRecall = 0;
  let totalF1 = 0;

  for (let i = 0; i < n; i++) {
    const tp = matrix[i][i];
    const actualPos = matrix[i].reduce((sum, v) => sum + v, 0);
    let predictedPos = 0;
    for (let j = 0; j < n; j++) predictedPos += matrix[j][i];

    const precision = predictedPos === 0 ? 0 : tp / predictedPos;
    const recall = actualPos === 0 ? 0 : tp / actualPos;
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

    totalPrecision += precision;
    totalRecall += recall;
    totalF1 += f1;
  }

  return {
    precision: totalPrecision / n,
    recall: totalRecall / n,
    f1: totalF1 / n,
  };
}

function formatAvg(values?: number[], decimals = 1): string {
  if (!values || values.length === 0) return "-";
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return avg.toFixed(decimals);
}

function formatAvgMb(values?: number[]): string {
  if (!values || values.length === 0) return "-";
  const avgMb = values.reduce((a, b) => a + b, 0) / values.length / (1024 * 1024);
  return `${avgMb.toFixed(1)} MB`;
}

function formatKb(bytes?: number): string {
  if (!bytes || bytes <= 0) return "-";
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const scenarioId = params?.id;

  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [trainingSessions, setTrainingSessions] = useState<TrainingModel[]>([]);
  const [evaluations, setEvaluations] = useState<ModelEvaluation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [renameOpen, setRenameOpen] = useState<boolean>(false);
  const [renameName, setRenameName] = useState<string>("");
  const [renameDescription, setRenameDescription] = useState<string>("");
  const [renaming, setRenaming] = useState<boolean>(false);
  const { setColorScheme } = useMantineColorScheme();

  useEffect(() => {
    const syncTheme = () => {
      const savedTheme = localStorage.getItem("theme");
      const isDark =
        document.documentElement.classList.contains("dark") || savedTheme === "dark";
      setColorScheme(isDark ? "dark" : "light");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [setColorScheme]);

  useEffect(() => {
    if (!scenarioId) return;
    setLoading(true);
    Promise.all([
      ScenarioService.getScenarioById(scenarioId),
      TrainingSessionService.getAllTrainingData(scenarioId),
      ModelEvaluationService.getModelEvaluationData(scenarioId),
    ]).then(([scenarioRes, trainingRes, evalRes]) => {
      setScenario(scenarioRes.data ?? null);
      setTrainingSessions(trainingRes.data ?? []);
      setEvaluations(evalRes ?? []);
      setLoading(false);
    });
  }, [scenarioId]);

  if (loading) {
    return (
      <div className="p-4">
        <Text size="sm" c="dimmed">
          Memuat detail skenario...
        </Text>
      </div>
    );
  }

  if (!scenario) {
    return (
      <Stack gap="md">
        <Button variant="default" w="fit-content" onClick={() => router.push("/scenarios")}>
          ← Kembali ke Scenarios
        </Button>
        <Text c="red">Skenario tidak ditemukan.</Text>
      </Stack>
    );
  }

  const handleRename = async () => {
    if (!scenario || !renameName.trim()) {
      notifications.show({
        title: "Nama Skenario Wajib Diisi",
        message: "Masukkan nama skenario terlebih dahulu.",
        color: "red",
      });
      return;
    }

    setRenaming(true);
    const res = await ScenarioService.renameScenario(scenario.id, {
      name: renameName.trim(),
      description: renameDescription.trim(),
    });
    setRenaming(false);

    if (res.status >= 200 && res.status < 300 && res.data) {
      setScenario(res.data);
      setRenameOpen(false);
      notifications.show({
        title: "Skenario Diperbarui",
        message: res.message || "Nama skenario berhasil diubah.",
        color: "green",
      });
    } else {
      notifications.show({
        title: "Gagal Mengubah Skenario",
        message: res.message || "Terjadi kesalahan pada server.",
        color: "red",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Group justify="space-between" align="flex-start">
        <div>
          <Button
            variant="subtle"
            size="xs"
            px={0}
            mb={6}
            onClick={() => router.push("/scenarios")}
          >
            ← Kembali ke Scenarios
          </Button>
          <Group gap="sm">
            <Title order={2}>{scenario.name}</Title>
            <Badge color={scenario.status === "active" ? "green" : "gray"} variant="light">
              {scenario.status}
            </Badge>
          </Group>
          {scenario.description && (
            <Text size="sm" c="dimmed" mt={4}>
              {scenario.description}
            </Text>
          )}
          <Text size="xs" c="dimmed" mt={4}>
            Dibuat: {formatTimestamp(scenario.created_at)} • Total Ronde:{" "}
            {scenario.rounds?.length ?? 0}
          </Text>
        </div>
        <Button
          variant="light"
          size="sm"
          onClick={() => {
            setRenameName(scenario.name);
            setRenameDescription(scenario.description || "");
            setRenameOpen(true);
          }}
        >
          Rename Skenario
        </Button>
      </Group>

      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <Title order={4} mb="md">
          Daftar Ronde
        </Title>

        {!scenario.rounds || scenario.rounds.length === 0 ? (
          <Text size="sm" c="dimmed">
            Belum ada ronde pada skenario ini.
          </Text>
        ) : (
          <Accordion variant="separated" multiple>
            {scenario.rounds.map((round) => {
              const roundTrainings = trainingSessions.filter(
                (t) => t.round_id === round.round_id
              );
              const roundEvaluations = evaluations.filter(
                (e) => e.round_id === round.round_id
              );

              return (
                <Accordion.Item key={round.round_id} value={round.round_id}>
                  <Accordion.Control>
                    <Group justify="space-between" pr="sm">
                      <Group gap="xs">
                        <Text fw={600}>Ronde {round.round_number}</Text>
                        <Badge
                          color={round.status === "active" ? "blue" : "gray"}
                          variant="light"
                        >
                          {round.status}
                        </Badge>
                      </Group>
                      <Text size="xs" c="dimmed">
                        {roundTrainings.length} Training Session • {roundEvaluations.length} Evaluasi
                      </Text>
                    </Group>
                  </Accordion.Control>

                  <Accordion.Panel>
                    <Stack gap="lg">
                      {/* Training Sessions */}
                      <div>
                        <Title order={5} mb="xs">
                          Training Sessions
                        </Title>
                        {roundTrainings.length === 0 ? (
                          <Text size="sm" c="dimmed">
                            Belum ada training session pada ronde ini.
                          </Text>
                        ) : (
                          <Table striped highlightOnHover>
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th>User ID</Table.Th>
                                <Table.Th>Jumlah Data</Table.Th>
                                <Table.Th>Init Loss</Table.Th>
                                <Table.Th>Final Loss</Table.Th>
                                <Table.Th>Final Accuracy</Table.Th>
                                <Table.Th>Latency (Pure/Total)</Table.Th>
                                <Table.Th>Avg CPU</Table.Th>
                                <Table.Th>RAM (JVM / Native)</Table.Th>
                                <Table.Th>Comm (Up / Down)</Table.Th>
                                <Table.Th>Status</Table.Th>
                                <Table.Th>Waktu</Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {roundTrainings.map((session) => (
                                <Table.Tr key={session.session_id}>
                                  <Table.Td>{session.user_id}</Table.Td>
                                  <Table.Td>{session.num_data}</Table.Td>
                                  <Table.Td>{session.init_loss?.toFixed(4)}</Table.Td>
                                  <Table.Td>{session.final_loss?.toFixed(4)}</Table.Td>
                                  <Table.Td>{session.final_accuracy?.toFixed(4)}</Table.Td>
                                  <Table.Td>
                                    {session.pure_training_time ? `${session.pure_training_time}ms` : "-"} /{" "}
                                    {session.training_time ? `${session.training_time}ms` : "-"}
                                  </Table.Td>
                                  <Table.Td>
                                    {session.cpu_usage && session.cpu_usage.length > 0
                                      ? `${formatAvg(session.cpu_usage, 1)}%`
                                      : "-"}
                                  </Table.Td>
                                  <Table.Td>
                                    {formatAvgMb(session.memory_usage)} /{" "}
                                    {formatAvgMb(session.native_memory_usage)}
                                  </Table.Td>
                                  <Table.Td>
                                    {formatKb(session.upload_bytes)} / {formatKb(session.download_bytes)}
                                  </Table.Td>
                                  <Table.Td>
                                    <Badge
                                      color={session.status === "trained" ? "green" : "yellow"}
                                      variant="light"
                                    >
                                      {session.status}
                                    </Badge>
                                  </Table.Td>
                                  <Table.Td>{formatTimestamp(session.created_at)}</Table.Td>
                                </Table.Tr>
                              ))}
                            </Table.Tbody>
                          </Table>
                        )}
                      </div>

                      <Divider />

                      {/* Model Evaluations */}
                      <div>
                        <Title order={5} mb="xs">
                          Hasil Evaluasi Model
                        </Title>
                        {roundEvaluations.length === 0 ? (
                          <Text size="sm" c="dimmed">
                            Belum ada hasil evaluasi model untuk ronde ini.
                          </Text>
                        ) : (
                          <Table striped highlightOnHover>
                            <Table.Thead>
                              <Table.Tr>
                                <Table.Th>Versi Model</Table.Th>
                                <Table.Th>Accuracy</Table.Th>
                                <Table.Th>Precision (Macro)</Table.Th>
                                <Table.Th>Recall (Macro)</Table.Th>
                                <Table.Th>F1 Score (Macro)</Table.Th>
                                <Table.Th>Loss</Table.Th>
                                <Table.Th>Waktu</Table.Th>
                              </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                              {roundEvaluations.map((ev, idx) => {
                                const acc = computeAccuracyFromMatrix(ev.confusion_matrix);
                                const macro = computeMacroMetrics(ev.confusion_matrix);
                                return (
                                  <Table.Tr key={ev._id ?? idx}>
                                    <Table.Td>{ev.model_version || "-"}</Table.Td>
                                    <Table.Td>{acc.toFixed(4)}</Table.Td>
                                    <Table.Td>{macro.precision.toFixed(4)}</Table.Td>
                                    <Table.Td>{macro.recall.toFixed(4)}</Table.Td>
                                    <Table.Td>{macro.f1.toFixed(4)}</Table.Td>
                                    <Table.Td>{ev.loss !== undefined ? ev.loss.toFixed(4) : "-"}</Table.Td>
                                    <Table.Td>
                                      {ev.created_at ? formatTimestamp(ev.created_at) : "-"}
                                    </Table.Td>
                                  </Table.Tr>
                                );
                              })}
                            </Table.Tbody>
                          </Table>
                        )}
                      </div>
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              );
            })}
          </Accordion>
        )}
      </div>

      <Modal
        opened={renameOpen}
        onClose={() => !renaming && setRenameOpen(false)}
        title="Rename Skenario"
        centered
      >
        <Stack>
          <TextInput
            label="Nama Skenario"
            placeholder="Masukkan nama skenario baru"
            value={renameName}
            onChange={(e) => setRenameName(e.currentTarget.value)}
            required
          />
          <Textarea
            label="Deskripsi"
            placeholder="Catatan konfigurasi atau tujuan eksperimen..."
            value={renameDescription}
            onChange={(e) => setRenameDescription(e.currentTarget.value)}
            minRows={3}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setRenameOpen(false)} disabled={renaming}>
              Batal
            </Button>
            <Button onClick={handleRename} loading={renaming}>
              Simpan Perubahan
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
