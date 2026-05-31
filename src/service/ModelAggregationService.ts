import APIResponse from "@/models/APIResponse/APIResponse"
import { TrainingModel } from "@/models/domain/TrainingModel"
import APIService from "./APIService"
import HandleAxiosException from "@/util/HandleAxiosExcption"


const ModelAggregationService = {
    async aggregateTrainingModel() : Promise<APIResponse<TrainingModel>> {
       const apiservice = APIService.get("/model/update");
       return apiservice.then((response) => {
        return {
            status : response.status,
            message : response.data.message,
            data : response.data.data
        }
       }).catch((exception) => {
        return new Promise((resolve) => {
            HandleAxiosException(exception, (result) => {
                resolve({
                    status: result.status,
                    message: result.message,
                    data: undefined
                });
            });
        });
       })
    }
}


export default ModelAggregationService;