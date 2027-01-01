import APIResponse from "@/models/APIResponse/APIResponse";
import APIService from "./APIService";
import DistributedTrainingLabelResponse from "@/models/APIResponse/DistributedTrainingLabelResponse";
import TotalTrainingCount from "@/models/domain/TotalTrainingCount";
import TotalTrainingSessionCount from "@/models/APIResponse/TotalTrainingSessionCount";
import { TrainingModel } from "@/models/domain/TrainingModel";
import HandleAxiosException from "@/util/HandleAxiosExcption";
import { TrainingSessionResponse } from "@/models/APIResponse/TrainingSessionResponse";

const TrainingSessionService = {
    async getDistributedLabel(scenarioId?: string): Promise<DistributedTrainingLabelResponse>{
        try{
            const params: Record<string, string> = {};
            if (scenarioId) params.scenario_id = scenarioId;
            const response = await APIService.get<APIResponse<DistributedTrainingLabelResponse>>("/training/label", { params });
            return {
                label_count : response.data.data?.label_count ?? []
            }
        }catch{
            return { label_count : []}
        }
    },

    async getTotalTrainingSessionCount(scenarioId?: string) : Promise<TotalTrainingCount|undefined>{
        try{
            const params: Record<string, string> = {};
            if (scenarioId) params.scenario_id = scenarioId;
            const response = await APIService.get<APIResponse<TotalTrainingSessionCount>>("/training/count", { params })
            const data = response.data.data
            if(data == undefined) return
            return {
                total_pending : data.total_pending,
                total_trained : data.total_trained
            }
        }catch{
            return 
        }
    },

    async getAllTrainingData(scenarioId?: string, roundId?: string) : Promise<APIResponse<TrainingModel[]>>{
        try{
            const params: Record<string, string> = {};
            if (scenarioId) params.scenario_id = scenarioId;
            if (roundId) params.round_id = roundId;
            const response = await APIService.get<APIResponse<TrainingSessionResponse[]>>("/training", { params });
            return {
                status : response.status,
                message : response.data.message,
                data : response.data.data
            }
        }catch(exception){
            return new Promise((resolve) => {
                HandleAxiosException(exception, (result) => {
                    resolve({
                        status: result.status,
                        message: result.message,
                        data: undefined
                    });
                });
            });
        }
    },

    async getAlPendinglTrainingData() : Promise<APIResponse<TrainingModel[]>>{
        try{
            const response = await APIService.get<APIResponse<TrainingSessionResponse[]>>("/training/ready");
            return {
                status : response.status,
                message : response.data.message,
                data : response.data.data
            }
        }catch(exception){
            return new Promise((resolve) => {
                HandleAxiosException(exception, (result) => {
                    resolve({
                        status: result.status,
                        message: result.message,
                        data: undefined
                    });
                });
            });
        }
    }
}

export default TrainingSessionService;