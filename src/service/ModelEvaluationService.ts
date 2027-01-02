import APIService from "./APIService";
import APIResponse from "@/models/APIResponse/APIResponse";
import ModelEvaluation from "@/models/domain/ModelEvaluation";
import ModelEvaluationResponse from "@/models/APIResponse/ModelEvaluationResponse";

const ModelEvaluationService = {
    async getModelEvaluationData(scenarioId?: string, roundId?: string) : Promise<Array<ModelEvaluation>|undefined>{
        try{
            const params: Record<string, string> = {};
            if (scenarioId) params.scenario_id = scenarioId;
            if (roundId) params.round_id = roundId;
            const response = await APIService.get<APIResponse<Array<ModelEvaluationResponse>>>("/model/evaluation", { params })
            const data =  response.data.data

            return data
        }catch{
            console.log("Terjadi masalah saat mengambil data evaluasi dari server")
            return
        }
    },

    async evaluateModel(): Promise<APIResponse<null>>{
        try{
            const response = await APIService.get<APIResponse<null>>("/model/evaluate")
            const data = response.data
            return data
        }catch(exception){
            console.log("Terjadi masalah saat melakukan evaluasi model")
            return {
                status: 500,
                message: "Internal Client Error",
                data: null
            }
        }
    }
}

export default ModelEvaluationService;