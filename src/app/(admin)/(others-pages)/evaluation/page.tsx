'use client';
import ConfusionMatrix from "@/components/charts/matrix/ConfusionMatrix";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import StatisticsChart from "@/components/ecommerce/StatisticsChart";
import ModelEvaluation from "@/models/domain/ModelEvaluation";
import ModelEvaluationService from "@/service/ModelEvaluationService";
import { Scenario } from "@/models/domain/Scenario";
import ScenarioService from "@/service/ScenarioService";
import { Divider, SegmentedControl, Select, Table, Title, TextInput , Button} from "@mantine/core";
import options from "../../../../components/charts/options/EvaluationChartOption";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import TablePagination from "@/components/tables/Pagination";
import ClassifierParamService from "@/service/ClassifierParamService";
import { formatTimestamp } from "@/util/DateUtil";
import JobService, { JobStatus } from "@/service/JobService";
import JobProgressBanner from "@/components/common/JobProgressBanner";

const ReactApexChart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
});

interface Eval{
    accuracy : Array<number>,
    error_rate : Array<number>,
    recall : Array<number>,
    precision : Array<number>,
    f1_score : Array<number>,
    confusion_matrix : Array<Array<number>>
}

type Metric1D = Exclude<keyof Eval, 'confusion_matrix'>;

export default function ModelEvaluationPage() {
    const [evalData, setEvalData] = useState<ModelEvaluation[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [selectedConfusionMatrix, setSelectedConfusionMatrix] = useState<Array<Array<number>>>([[]])
    const labels = ["Plastik", "Kertas", "Kaca", "Logam", "Kardus", "Sampah"];
    const [value, setValue] = useState<string>('accuracy');
    const [distributedLabel, setDistributedLabel] = useState<Array<number>>()
    const [searchKey, setSearchKey] = useState<string>("");
    const [enableModelEvaluation , setEnableModelEvaluation] = useState(true);
    const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
    const [currentPaginationIndex, setCurrentPaginationIndex] = useState<number>(1);
    const [scenarios, setScenarios] = useState<Scenario[]>([]);
    const [selectedScenarioId, setSelectedScenarioId] = useState<string>("all");
    const numOfDataPerPage = 6;

    function fetchEvaluationData(scenarioIdParam?: string){
         const targetScenarioId = scenarioIdParam ?? selectedScenarioId;
         const queryScenarioId = targetScenarioId === "all" ? undefined : targetScenarioId;
         ModelEvaluationService.getModelEvaluationData(queryScenarioId).then((data) => {
            const list = data || [];
            setEvalData(list);
            setCurrentPaginationIndex(1);
            if(list.length > 0){
                setSelectedConfusionMatrix(list[0].confusion_matrix);
                setDistributedLabel(list[0][value as Metric1D]);
                setSelectedId(0);
            } else {
                setSelectedConfusionMatrix([[]]);
                setDistributedLabel([]);
                setSelectedId(null);
            }
        });
    }

    useEffect(() => {
       ScenarioService.getAllScenarios().then((res) => {
           const list = res.data || [];
           setScenarios(list);
           const active = list.find((s) => s.status === "active");
           const initialScenarioId = active ? active.id : (list[0]?.id ?? "all");
           setSelectedScenarioId(initialScenarioId);
       });
    }, []);

    useEffect(() => {
       fetchEvaluationData(selectedScenarioId);
    }, [selectedScenarioId]);

    useEffect(() => {
       JobService.getJobStatus().then((st) => {
           if (st) setJobStatus(st);
       });
    }, []);

    useEffect(() => {
       if (jobStatus?.status !== "running") return;
       const timer = setInterval(async () => {
           const st = await JobService.getJobStatus();
           if (st) {
               setJobStatus(st);
               if (st.status !== "running") {
                   setEnableModelEvaluation(true);
                   fetchEvaluationData(selectedScenarioId);
               }
           }
       }, 1000);
       return () => clearInterval(timer);
    }, [jobStatus?.status, selectedScenarioId]);

    function handleModelEvaluation(){
        setEnableModelEvaluation(false);
        ModelEvaluationService.evaluateModel().then((response)=>{
            JobService.getJobStatus().then((st) => {
                if (st) setJobStatus(st);
            });
            if (response.status >= 400) {
                alert(response.message);
                setEnableModelEvaluation(true);
            }
        });
            
    }

    // FUNGSI BARU: Menghitung Macro Average Precision, Recall, & F1 langsung dari Confusion Matrix
    const getMacroMetricsFromMatrix = (matrix: number[][]) => {
        if (!matrix || matrix.length === 0 || matrix[0].length === 0) {
            return { precision: 0, recall: 0, f1: 0 };
        }

        const numClasses = matrix.length;
        let totalPrecision = 0;
        let totalRecall = 0;
        let totalF1 = 0;

        for (let i = 0; i < numClasses; i++) {
            const tp = matrix[i][i];

            // Total Baris i (Actual Positive)
            const actualPositive = matrix[i].reduce((sum, val) => sum + val, 0);

            // Total Kolom i (Predicted Positive)
            let predictedPositive = 0;
            for (let j = 0; j < numClasses; j++) {
                predictedPositive += matrix[j][i];
            }

            const precision = predictedPositive === 0 ? 0 : tp / predictedPositive;
            const recall = actualPositive === 0 ? 0 : tp / actualPositive;
            const f1 = (precision + recall) === 0 ? 0 : (2 * precision * recall) / (precision + recall);

            totalPrecision += precision;
            totalRecall += recall;
            totalF1 += f1;
        }

        return {
            precision: totalPrecision / numClasses,
            recall: totalRecall / numClasses,
            f1: totalF1 / numClasses
        };
    };

    const getAccuracy  = (arr:number[][]) =>{
        let totalCorrect : number = 0;
        let totalData : number = 0;
        for(let i = 0; i < arr.length ; i++){
            for(let j = 0 ; j< arr.length ; j++){
                totalData += arr[i][j];
            }
            totalCorrect += arr[i][i];
        }
        return totalData === 0 ? 0 : totalCorrect/totalData;
    };

    const getLoss  = (arr:number[][]) =>{
        let totalIncorrect : number = 0;
        let totalData : number = 0;
        for(let i = 0; i < arr.length ; i++){
            for(let j = 0 ; j< arr.length ; j++){
                totalData += arr[i][j];
                if(i !== j){
                    totalIncorrect += arr[i][j];
                }
            }
        }
        return totalData === 0 ? 0 : totalIncorrect/totalData;
    };

    function handleSaveClassifierParam(){
       ClassifierParamService.saveClassifierParam().then((response)=>{
        alert(response.message);
       });
    }

    return (
        <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
                <div>
                    <Button disabled={!enableModelEvaluation || jobStatus?.status === "running"} onClick={handleModelEvaluation}>Evaluate Model</Button>
                    <Button className="ml-2" onClick={handleSaveClassifierParam}>Save Classifier Param</Button>
                </div>
                <Select
                    label="Filter Skenario"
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
                    className="w-full sm:w-72"
                />
            </div>

                
            <PageBreadcrumb pageTitle="Model Evaluation" />

            <JobProgressBanner job={jobStatus} />

            <StatisticsChart scenarioId={selectedScenarioId === "all" ? undefined : selectedScenarioId} />

            <div className="w-full mt-5 rounded-2xl mb-10 border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3 md:p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                        <Title order={2} className="pb-5 text-gray-800 dark:text-white/90">Confusion Matrix</Title>

                        <div className="mb-5">
                            <ConfusionMatrix matrixData={selectedConfusionMatrix} labels={labels}/>
                        </div>
                    </div>

                    <div className="lg:border-l border-gray-200 dark:border-gray-800 lg:pl-8">
                        <Title order={2} className="pb-5 text-gray-800 dark:text-white/90 ">Statistik</Title>
                        <SegmentedControl
                            value={value}
                            onChange={(val)=>{
                                if (evalData.length > 0 && selectedId !== null) {
                                    setDistributedLabel(evalData[selectedId][val as Metric1D]);
                                }
                                setValue(val);
                            }}
                            data={[
                                { label: 'Akurasi', value: 'accuracy' },
                                { label: 'Error Rate', value: 'error_rate' },
                                { label: 'Precision', value: 'precision' },
                                { label: 'Recall', value: 'recall' },
                                { label: 'F1 Score', value: 'f1_score' },
                            ]}
                            />
                        <Title order={5} className="pt-4 pl-2 font-normal text-gray-800 dark:text-white/90"> *semakin {value === 'accuracy' || value === 'precision' || value === 'recall' || value === 'f1_score' ? 'tinggi' : 'rendah'} lebih baik</Title>

                        <div className="max-w-full overflow-x-hidden custom-scrollbar">
                            <div className="-ml-5 min-w-[650px] xl:min-w-full pl-2 pt-10">
                            <ReactApexChart
                                options={options}
                                series={[
                                    {
                                        name: "Value",
                                        data: distributedLabel ?? [],
                                    },
                                ]}
                                type="bar"
                                height={350}
                            />
                            </div>
                        </div>
                    </div>
                </div>
                
                <div className="mt-10">
                    <Title order={3} className="pb-2 text-gray-800 dark:text-white/90">Evaluation Data (Based on Round) </Title>
                    <Divider className="pb-5"></Divider>

                    <div className="flex justify-end items-center w-full gap-3 mb-5 mt-3"> 
                      <Title className="text-gray-800 dark:text-white/90" order={5}>Search : </Title>
                      <TextInput
                        className="w-full sm:w-1/2 lg:w-1/3"
                        value={String(searchKey)}
                        onChange={(event) => setSearchKey(event.currentTarget.value)}
                        placeholder="Masukkan kata kunci pencarian"
                      />
                    </div>

                    <Table highlightOnHover>
                        <Table.Thead>
                            <Table.Tr>
                                <Table.Th className="text-sm font-semibold text-gray-600 dark:text-gray-300">Waktu</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">Accuracy</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">Error Rate</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">Precision (Macro)</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">Recall (Macro)</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">F1 Score (Macro)</Table.Th>
                                <Table.Th className="text-lg text-gray-800 dark:text-white/90">Loss</Table.Th>
                            </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                            {evalData.map((item, index) => {
                              if(index < (numOfDataPerPage * (currentPaginationIndex-1)) || index >= (numOfDataPerPage*currentPaginationIndex)) return null;
                              
                              // PANGGIL FUNGSI PERHITUNGAN BARU DI SINI
                              const macroMetrics = getMacroMetricsFromMatrix(item.confusion_matrix);

                              return (
                                <Table.Tr 
                                    key={index} 
                                    onClick={() => {
                                        setSelectedId(index);
                                        setSelectedConfusionMatrix(item.confusion_matrix);
                                        setDistributedLabel(item[value as Metric1D]);
                                    }}
                                    bg={selectedId === index ? 'rgba(59, 130, 246, 0.12)' : undefined}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <Table.Td className="text-sm text-gray-800 dark:text-white/90">{item.created_at ? formatTimestamp(item.created_at) : "-"}</Table.Td>
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{getAccuracy(item.confusion_matrix).toFixed(4)}</Table.Td>
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{getLoss(item.confusion_matrix).toFixed(4)}</Table.Td>
                                    
                                    {/* Menampilkan hasil kalkulasi langsung dari matriks */}
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{macroMetrics.precision.toFixed(4)}</Table.Td>
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{macroMetrics.recall.toFixed(4)}</Table.Td>
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{macroMetrics.f1 ? macroMetrics.f1.toFixed(4) : 'N/A'}</Table.Td>
                                    
                                    <Table.Td className="text-lg text-gray-800 dark:text-white/90">{item.loss ? item.loss.toFixed(4) : 'N/A'}</Table.Td>
                                </Table.Tr>
                              )
                            }
                            )}
                        </Table.Tbody>
                    </Table>
                   <TablePagination currentPage={currentPaginationIndex} totalPages={Math.ceil(evalData.length/numOfDataPerPage)} totalData={evalData.length} onPageChange={(idx)=>setCurrentPaginationIndex(idx)}/>
                </div>
            </div>
        </div>
    );
}