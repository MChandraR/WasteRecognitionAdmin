'use client';

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Button,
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
import ScenarioService from "@/service/ScenarioService";
import { formatTimestamp } from "@/util/DateUtil";

export default function ScenariosPage() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [renameTarget, setRenameTarget] = useState<Scenario | null>(null);
  const [renameName, setRenameName] = useState<string>("");
  const [renameDescription, setRenameDescription] = useState<string>("");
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

  const fetchScenarios = async () => {
    setLoading(true);
    const res = await ScenarioService.getAllScenarios();
    if (res.data) {
      setScenarios(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchScenarios();
  }, []);

  const handleCreateScenario = async () => {
    if (!name.trim()) {
      notifications.show({
        title: "Nama Skenario Wajib Diisi",
        message: "Masukkan nama skenario terlebih dahulu.",
        color: "red",
      });
      return;
    }

    setSubmitting(true);
    const res = await ScenarioService.createScenario({
      name: name.trim(),
      description: description.trim(),
    });
    setSubmitting(false);

    if (res.status >= 200 && res.status < 300 && res.data) {
      notifications.show({
        title: "Skenario Baru Dibuat",
        message: res.message || "Model fresh dimuat ulang dan evaluasi awal selesai.",
        color: "green",
      });
      setName("");
      setDescription("");
      setModalOpen(false);
      fetchScenarios();
    } else {
      notifications.show({
        title: "Gagal Membuat Skenario",
        message: res.message || "Terjadi kesalahan pada server.",
        color: "red",
      });
    }
  };

  const handleCreateRound = async (scenarioId: string) => {
    setSubmitting(true);
    const res = await ScenarioService.createRound(scenarioId);
    setSubmitting(false);

    if (res.status >= 200 && res.status < 300 && res.data) {
      notifications.show({
        title: "Ronde Baru Dibuat",
        message: res.message || "Ronde baru berhasil ditambahkan.",
        color: "green",
      });
      fetchScenarios();
    } else {
      notifications.show({
        title: "Gagal Membuat Ronde",
        message: res.message || "Terjadi kesalahan pada server.",
        color: "red",
      });
    }
  };

  const openRenameModal = (scenario: Scenario) => {
    setRenameTarget(scenario);
    setRenameName(scenario.name);
    setRenameDescription(scenario.description || "");
  };

  const handleRenameScenario = async () => {
    if (!renameTarget) return;
    if (!renameName.trim()) {
      notifications.show({
        title: "Nama Skenario Wajib Diisi",
        message: "Masukkan nama skenario terlebih dahulu.",
        color: "red",
      });
      return;
    }

    setSubmitting(true);
    const res = await ScenarioService.renameScenario(renameTarget.id, {
      name: renameName.trim(),
      description: renameDescription.trim(),
    });
    setSubmitting(false);

    if (res.status >= 200 && res.status < 300 && res.data) {
      notifications.show({
        title: "Skenario Diperbarui",
        message: res.message || "Nama skenario berhasil diubah.",
        color: "green",
      });
      setRenameTarget(null);
      fetchScenarios();
    } else {
      notifications.show({
        title: "Gagal Mengubah Skenario",
        message: res.message || "Terjadi kesalahan pada server.",
        color: "red",
      });
    }
  };

  const activeScenario = scenarios.find((s) => s.status === "active");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Title order={2}>Manajemen Skenario &amp; Ronde</Title>
          <Text size="sm" c="dimmed">
            Kelola skenario eksperimen Federated Learning beserta ronde pelatihan dan reset state model S3.
          </Text>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Buat Skenario Baru</Button>
      </div>

      {/* Active Scenario Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Group gap="xs" mb={4}>
              <Text fw={600} size="lg">
                Skenario Aktif: {activeScenario ? activeScenario.name : "Belum ada skenario aktif"}
              </Text>
              {activeScenario && (
                <Badge color="green" variant="light">
                  active
                </Badge>
              )}
            </Group>
            {activeScenario?.description && (
              <Text size="sm" c="dimmed">
                {activeScenario.description}
              </Text>
            )}
          </div>
          {activeScenario && (
            <Button
              variant="light"
              loading={submitting}
              onClick={() => handleCreateRound(activeScenario.id)}
            >
              + Tambah Ronde Baru
            </Button>
          )}
        </div>

        {activeScenario && activeScenario.rounds.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {activeScenario.rounds.map((r) => (
              <Badge
                key={r.round_id}
                color={r.status === "active" ? "blue" : "gray"}
                variant={r.status === "active" ? "filled" : "light"}
                size="lg"
              >
                Ronde {r.round_number} ({r.status})
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Scenarios History Table */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <Title order={4} mb={4}>
          Daftar Skenario
        </Title>
        <Text size="xs" c="dimmed" mb="md">
          Double-klik baris skenario untuk melihat detail ronde, training session, dan hasil evaluasi.
        </Text>
        {loading ? (
          <Text size="sm" c="dimmed">
            Memuat data skenario...
          </Text>
        ) : scenarios.length === 0 ? (
          <Text size="sm" c="dimmed">
            Belum ada skenario. Klik &quot;Buat Skenario Baru&quot; untuk memulai.
          </Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Nama Skenario</Table.Th>
                <Table.Th>Deskripsi</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th>Jumlah Ronde</Table.Th>
                <Table.Th>Dibuat</Table.Th>
                <Table.Th>Aksi</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {scenarios.map((scenario) => (
                <Table.Tr
                  key={scenario.id}
                  onDoubleClick={() => router.push(`/scenarios/${scenario.id}`)}
                  style={{ cursor: "pointer" }}
                >
                  <Table.Td fw={500}>{scenario.name}</Table.Td>
                  <Table.Td>{scenario.description || "-"}</Table.Td>
                  <Table.Td>
                    <Badge color={scenario.status === "active" ? "green" : "gray"} variant="light">
                      {scenario.status}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{scenario.rounds?.length ?? 0}</Table.Td>
                  <Table.Td>{formatTimestamp(scenario.created_at)}</Table.Td>
                  <Table.Td>
                    <Button
                      size="xs"
                      variant="light"
                      onClick={(e) => {
                        e.stopPropagation();
                        openRenameModal(scenario);
                      }}
                    >
                      Rename
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </div>

      {/* Create Scenario Modal */}
      <Modal
        opened={modalOpen}
        onClose={() => !submitting && setModalOpen(false)}
        title="Buat Skenario Baru"
        centered
      >
        <Stack>
          <Text size="xs" c="dimmed">
            Membuat skenario baru akan menandai skenario sebelumnya sebagai <b>completed</b>,
            mengarsipkan isi <code>models/</code> di S3 ke <code>archived/</code>, menyalin model
            fresh dari <code>default/</code>, memuat ulang model di server, dan menjalankan
            evaluasi awal secara otomatis.
          </Text>
          <TextInput
            label="Nama Skenario"
            placeholder="Contoh: Non-IID Alpha 0.5"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            required
          />
          <Textarea
            label="Deskripsi"
            placeholder="Catatan konfigurasi atau tujuan eksperimen..."
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
            minRows={3}
          />
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={() => setModalOpen(false)} disabled={submitting}>
              Batal
            </Button>
            <Button onClick={handleCreateScenario} loading={submitting}>
              Buat &amp; Reset Model
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Rename Scenario Modal */}
      <Modal
        opened={renameTarget !== null}
        onClose={() => !submitting && setRenameTarget(null)}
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
            <Button variant="default" onClick={() => setRenameTarget(null)} disabled={submitting}>
              Batal
            </Button>
            <Button onClick={handleRenameScenario} loading={submitting}>
              Simpan Perubahan
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
