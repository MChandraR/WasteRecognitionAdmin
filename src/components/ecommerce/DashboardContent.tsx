'use client';

import { useEffect, useState } from "react";
import { Select } from "@mantine/core";
import { EcommerceMetrics } from "@/components/ecommerce/EcommerceMetrics";
import ModelStatisticChart from "@/components/ecommerce/ModelStatisticChart";
import LabelDistributionChart from "@/components/ecommerce/LabelDistributionChart";
import StatisticsChart from "@/components/ecommerce/StatisticsChart";
import { Scenario } from "@/models/domain/Scenario";
import ScenarioService from "@/service/ScenarioService";

export default function DashboardContent() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("all");

  useEffect(() => {
    ScenarioService.getAllScenarios().then((res) => {
      const list = res.data || [];
      setScenarios(list);
      const active = list.find((s) => s.status === "active");
      setSelectedScenarioId(active ? active.id : (list[0]?.id ?? "all"));
    });
  }, []);

  const activeScenarioParam = selectedScenarioId === "all" ? undefined : selectedScenarioId;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/3">
        <div>
          <h2 className="text-base font-semibold text-gray-800 dark:text-white/90">
            Statistik Skenario
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Pilih skenario (aktif maupun selesai) untuk memfilter statistik dashboard.
          </p>
        </div>
        <Select
          placeholder="Pilih skenario"
          value={selectedScenarioId}
          onChange={(val) => setSelectedScenarioId(val || "all")}
          data={[
            { value: "all", label: "Semua Skenario" },
            ...scenarios.map((s) => ({
              value: s.id,
              label: `${s.name} (${s.status})`,
            })),
          ]}
          className="w-full sm:w-80"
        />
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        <div className="col-span-12 space-y-6 xl:col-span-7">
          <EcommerceMetrics scenarioId={activeScenarioParam} />
          <LabelDistributionChart scenarioId={activeScenarioParam} />
        </div>

        <div className="col-span-12 xl:col-span-5">
          <ModelStatisticChart scenarioId={activeScenarioParam} />
        </div>

        <div className="col-span-12">
          <StatisticsChart scenarioId={activeScenarioParam} />
        </div>
      </div>
    </div>
  );
}
