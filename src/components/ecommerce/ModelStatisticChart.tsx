"use client";
// import Chart from "react-apexcharts";
import { ApexOptions } from "apexcharts";

import dynamic from "next/dynamic";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { MoreDotIcon } from "@/icons";
import { useEffect, useState } from "react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import GlobalModelService from "@/service/GlobalModelService";
import GlobalModelInfo from "@/models/domain/GlobalModelInfo";
import ModelEvaluationService from "@/service/ModelEvaluationService";
// Dynamically import the ReactApexChart component
const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

export default function ModelStatisticChart({ scenarioId }: { scenarioId?: string } = {}) {
  const getDateTime = ()=>{
    const date =  new Date( (globalModelInfo?.last_updated ?? 1776439776) * 1000)
    return date.toLocaleString('id-ID', {
      year: 'numeric',
      month: 'long', // 'long' untuk nama bulan, '2-digit' untuk angka
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false // Pakai format 24 jam
    }).replace("pukul", " "); 
  }
  const [globalModelInfo, setGlobalModelInfo] = useState<GlobalModelInfo>();
  const [seriesChart, setSeriesChart] = useState<[number]>([Number( ( (globalModelInfo?.accuracy ?? 0 ) * 100.0 ).toFixed(2) )])

  const options: ApexOptions = {
    colors: ["#465FFF"],
    chart: {
      fontFamily: "Outfit, sans-serif",
      type: "radialBar",
      height: 330,
      sparkline: {
        enabled: true,
      },
    },
    plotOptions: {
      radialBar: {
        startAngle: -85,
        endAngle: 85,
        hollow: {
          size: "80%",
        },
        track: {
          background: "#E4E7EC",
          strokeWidth: "100%",
          margin: 5, // margin is in pixels
        },
        dataLabels: {
          name: {
            show: false,
          },
          value: {
            fontSize: "36px",
            fontWeight: "600",
            offsetY: -40,
            color: "#1D2939",
            formatter: function (val) {
              return val + "%";
            },
          },
        },
      },
    },
    fill: {
      type: "solid",
      colors: ["#465FFF"],
    },
    stroke: {
      lineCap: "round",
    },
    labels: ["Progress"],
  };

  const [isOpen, setIsOpen] = useState(false);

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  useEffect(() => {
    if (scenarioId) {
      Promise.all([
        GlobalModelService.getGlobalModelInfo(),
        ModelEvaluationService.getModelEvaluationData(scenarioId),
      ])
        .then(([info, evalList]) => {
          if (evalList && evalList.length > 0) {
            const latestEval = evalList[evalList.length - 1];
            const matrix = latestEval.confusion_matrix || [];
            let correct = 0;
            let total = 0;
            for (let i = 0; i < matrix.length; i++) {
              for (let j = 0; j < matrix[i].length; j++) {
                total += matrix[i][j];
                if (i === j) correct += matrix[i][j];
              }
            }
            const acc = total > 0 ? correct / total : 0;
            setGlobalModelInfo({
              ...info,
              model_version: latestEval.model_version || info.model_version,
              accuracy: acc,
              last_updated: latestEval.created_at ?? info.last_updated,
            });
            setSeriesChart([Number((acc * 100.0).toFixed(2))]);
          } else {
            setGlobalModelInfo({ ...info, accuracy: 0 });
            setSeriesChart([0]);
          }
        })
        .catch((error) => {
          console.error("Error fetching scenario model info:", error);
        });
      return;
    }

    GlobalModelService.getGlobalModelInfo()
      .then((response) => {
        console.log("Global Model Info:", response);
        setGlobalModelInfo(response)
        setSeriesChart([Number( ( (response.accuracy ) * 100.0 ).toFixed(2) )])
      })
      .catch((error) => {
        console.error("Error fetching global model info:", error);
      });
  }, [scenarioId]);


  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-100 dark:border-gray-800 dark:bg-gray-900">
      <div className="px-5 pt-5 bg-white shadow-default rounded-2xl pb-11 dark:bg-gray-900 sm:px-6 sm:pt-6">
        <div className="flex justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Statistik Model
            </h3>
            <p className="mt-1 font-normal text-gray-500 text-theme-sm dark:text-gray-400">
              Statistik model {globalModelInfo?.model_name} pada dataset yang digunakan untuk pelatihan dan pengujian model.
            </p>
          </div>
          <div className="relative inline-block">
            <button onClick={toggleDropdown} className="dropdown-toggle">
              <MoreDotIcon className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-300" />
            </button>
            <Dropdown
              isOpen={isOpen}
              onClose={closeDropdown}
              className="w-40 p-2"
            >
              <DropdownItem
                tag="a"
                onItemClick={closeDropdown}
                className="flex w-full font-normal text-left text-gray-500 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
              >
                View More
              </DropdownItem>
              <DropdownItem
                tag="a"
                onItemClick={closeDropdown}
                className="flex w-full font-normal text-left text-gray-500 rounded-lg hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
              >
                Delete
              </DropdownItem>
            </Dropdown>
          </div>
        </div>
        <div className="relative ">
          <div className="max-h-[330px]"> 
            { 
              globalModelInfo ? (
                <ReactApexChart
                  options={options}
                  series={[Number( ( (globalModelInfo.accuracy ) * 100.0 ).toFixed(2) )]}
                  type="radialBar"
                  height={330}
                />
                ) : (<></> ) 
            }
          </div>

          <span className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-[95%] rounded-full bg-success-50 px-3 py-1 text-xs font-medium text-success-600 dark:bg-success-500/15 dark:text-success-500">
            +10%
          </span>
        </div>
        <p className="mx-auto mt-10 w-full max-w-[380px] text-center text-sm text-gray-500 sm:text-base">
          Akurasi model mencapai {Number( ( (globalModelInfo?.accuracy ?? 0.0) * 100.0 ).toFixed(2) )}% yang menunjukkan bahwa model memiliki performa yang baik.
        </p>
      </div>

      <div className="flex items-center justify-center gap-5 px-6 py-3.5 sm:gap-8 sm:py-5 ">
        

        <div>
          <p className="mb-1 text-center text-gray-500 text-theme-xs dark:text-gray-400 sm:text-sm">
            Version
          </p>
          <p className="flex items-center justify-center gap-1 text-base font-semibold text-gray-800 dark:text-white/90 sm:text-lg">
            {globalModelInfo?.model_version}
          </p>
        </div>

        <div className="w-px bg-gray-200 h-7 dark:bg-gray-800"></div>

        <div>
          <p className="mb-1 text-center text-gray-500 text-theme-xs dark:text-gray-400 sm:text-sm">
            F1-Score
          </p>
          <p className="flex items-center justify-center gap-1 text-base font-semibold text-gray-800 dark:text-white/90 sm:text-lg">
            {globalModelInfo ? Number( ( (globalModelInfo.f1_score ) * 100.0 ).toFixed(2) ) : 0}%
          </p>
        </div>

        <div className="w-px bg-gray-200 h-7 dark:bg-gray-800"></div>

        <div>
          <p className="mb-1 text-center text-gray-500 text-theme-xs dark:text-gray-400 sm:text-sm">
            Error Rate
          </p>
          <p className="flex items-center justify-center gap-1 text-base font-semibold text-gray-800 dark:text-white/90 sm:text-lg">
            {globalModelInfo ? Number( ( (globalModelInfo.error_rate ) * 100.0 ).toFixed(2) ) : 0}%
          </p>
        </div>

        <div className="w-px bg-gray-200 h-7 dark:bg-gray-800"></div>

        <div>
          <p className="mb-1 text-center text-gray-500 text-theme-xs dark:text-gray-400 sm:text-sm">
            Last Update
          </p>
          <p className="flex items-center justify-center text-center gap-1  font-semibold text-gray-800 dark:text-white/90 sm:text-sm">
            { getDateTime() }
          </p>
        </div>

      </div>
    </div>
  );
}
