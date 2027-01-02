'use client'
import LineChartOne from "@/components/charts/line/LineChartOne";
import { TrainingModel } from "@/models/domain/TrainingModel";
import TrainingSessionService from "@/service/TrainingSessionService";
import { Button, Title, Text, Table, Card, Group, Stack, Badge, Box } from "@mantine/core";
import { useEffect, useState } from "react";
import UserService from "@/service/UserService";
import { UserStatisticResponse } from "@/models/APIResponse/UserStatisticResponse";
import NoData from "./no-data";
import ModelAggregationService from "@/service/ModelAggregationService";
import JobService, { JobStatus } from "@/service/JobService";
import JobProgressBanner from "@/components/common/JobProgressBanner";

export default function AveraginPage(){
    const [trainingData, setTrainingData] = useState<TrainingModel[]>([]);
    const [userStatistic, setUserStatistic] = useState<UserStatisticResponse>();
    const [enableAggregation, setEnableAggregation] = useState(false);
    const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
    // State untuk menyimpan index data training yang sedang dipilih/aktif
    const [selectedSessionIndex, setSelectedSessionIndex] = useState<number>(0);

    useEffect(()=>{
        TrainingSessionService.getAlPendinglTrainingData().then((response)=>{
            if(response.data) setTrainingData(response.data);
        });
    },[]);

    useEffect(()=>{
        setEnableAggregation(trainingData.length !== userStatistic?.total_users);
    },[trainingData, userStatistic]);

    useEffect(()=>{
        UserService.getUserStatistics("true", {
            onSuccess : (data)=>{
                setUserStatistic(data);
            },
            onError : (err)=>{
                console.error(err);
            }
        })
    },[]);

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
                    TrainingSessionService.getAlPendinglTrainingData().then((response) => {
                        if (response.data) setTrainingData(response.data);
                    });
                }
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [jobStatus?.status]);

    function handleAveraging(){
        ModelAggregationService.aggregateTrainingModel().then((response)=>{
            JobService.getJobStatus().then((st) => {
                if (st) setJobStatus(st);
            });
            if (response.status >= 400) {
                alert(response.message);
            }
        })      
    }

    const formatLocalDate = (timestamp: number | string) => {
        try {
            const ts = typeof timestamp === 'string' ? parseInt(timestamp, 10) : timestamp;
            if (isNaN(ts)) return String(timestamp);
            
            const date = new Date(ts * 1000); 
            return date.toLocaleDateString('id-ID', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return String(timestamp);
        }
    };

    const isReadyToAggregate = trainingData.length === userStatistic?.total_users;
    
    // Mengambil data training yang aktif berdasarkan baris yang diklik
    const activeTrainingData = trainingData[selectedSessionIndex];

    return (
        <div className="text-gray-800 dark:text-white/90">
            {/* Header Card / Control Panel */}
            <Card withBorder radius="lg" shadow="sm" p="xl" className="w-full mt-5 bg-white dark:bg-white/3 border-gray-200 dark:border-gray-800">
                <Group justify="space-between" align="center" wrap="wrap" gap="md">
                    <Stack gap="xs">
                        <Group gap="sm">
                            <Title order={2} className="tracking-tight font-bold">Current Training</Title>
                            <Badge 
                                color={isReadyToAggregate ? "green" : "orange"} 
                                size="lg" 
                                variant="light"
                            >
                                {trainingData.length} / {userStatistic?.total_users ?? 0} Client
                            </Badge>
                        </Group>
                        <Text size="sm" c="dimmed" className="max-w-md">
                            {isReadyToAggregate 
                                ? "Semua client telah mengirimkan model. Agregasi siap dilakukan." 
                                : "Menunggu semua client menyelesaikan pelatihan untuk melakukan agregasi model."
                            }
                        </Text>
                    </Stack>
                    <Button 
                        disabled={enableAggregation || jobStatus?.status === "running"} 
                        onClick={handleAveraging}
                        size="md"
                        radius="md"
                        color="blue"
                        className="shadow-sm transition-all hover:scale-[1.02]"
                    >
                        Averaging Model
                    </Button>
                    
                </Group>
            </Card>

            <JobProgressBanner job={jobStatus} />

            {/* Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mt-5">
                {/* Chart Section */}
                <Card withBorder radius="lg" shadow="sm" p="xl" className="bg-white dark:bg-white/3 border-gray-200 dark:border-gray-800 flex flex-col justify-between mb-10">
                    <Box className="mb-4">
                        <Title order={3} className="mb-1 font-semibold">
                            Statistik Training Client 
                            {activeTrainingData && <span className="text-blue-500 text-lg font-normal ml-2">({activeTrainingData.user_id})</span>}
                        </Title>
                        <Text size="xs" c="dimmed">Visualisasi loss progress dari training client yang dipilih</Text>
                    </Box>
                    
                    <Box>
                        {activeTrainingData ? ( 
                            <LineChartOne data={[{
                                series : "str",
                                data : activeTrainingData.training_loss
                            }]}/> 
                        ) : (
                            <NoData />
                        )}
                    </Box>
                </Card>

                {/* Table Section */}
                <Card withBorder radius="lg" shadow="sm" p="xl" className="bg-white dark:bg-white/3 border-gray-200 dark:border-gray-800 mb-10">
                    <Box className="mb-4">
                        <Title order={3} className="mb-1 font-semibold">Daftar Training User</Title>
                        <Text size="xs" c="dimmed">Klik pada baris tabel untuk melihat grafik data pelatihan user</Text>
                    </Box>

                    <Box className="overflow-x-auto">
                        <Table highlightOnHover verticalSpacing="sm">
                            <Table.Thead>
                                <Table.Tr className="border-b border-gray-100 dark:border-gray-800">
                                    <Table.Th className="w-12 text-center">No</Table.Th>
                                    <Table.Th>User ID</Table.Th>
                                    <Table.Th>Val Loss</Table.Th>
                                    <Table.Th>Akurasi</Table.Th>
                                    <Table.Th>Waktu Pelatihan</Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {trainingData.length > 0 ? (
                                    trainingData.map((data, index) => {
                                        const isSelected = selectedSessionIndex === index;
                                        return (
                                            <Table.Tr 
                                                key={data.session_id || index} 
                                                onClick={() => setSelectedSessionIndex(index)}
                                                className={`cursor-pointer transition-colors border-b border-gray-50 dark:border-gray-800/50 ${
                                                    isSelected 
                                                        ? 'bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/30' 
                                                        : 'hover:bg-gray-50/80 dark:hover:bg-gray-800/30'
                                                }`}
                                            >
                                                <Table.Td className="text-center font-medium">
                                                    {isSelected ? (
                                                        <span className="text-blue-500 font-bold">▶</span>
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </Table.Td>
                                                <Table.Td className={`font-mono text-sm ${isSelected ? 'text-blue-600 dark:text-blue-400 font-bold' : ''}`}>
                                                    {data.user_id}
                                                </Table.Td>
                                                <Table.Td className="font-semibold">{data.final_loss?.toFixed(4) ?? '-'}</Table.Td>
                                                <Table.Td>
                                                    <Badge color={isSelected ? "blue" : "gray"} variant={isSelected ? "filled" : "dot"}>
                                                        {(data.final_accuracy * 100).toFixed(2)}%
                                                    </Badge>
                                                </Table.Td>
                                                <Table.Td className="text-xs text-gray-500">
                                                    {formatLocalDate(data.created_at)}
                                                </Table.Td>
                                            </Table.Tr>
                                        );
                                    })
                                ) : (
                                    <Table.Tr>
                                        <Table.Td colSpan={5} className="text-center py-8 text-gray-400">
                                            Belum ada data training terkumpul.
                                        </Table.Td>
                                    </Table.Tr>
                                )}
                            </Table.Tbody>
                        </Table>
                    </Box>
                </Card>
            </div>
        </div>
    )
}