import APIService from "./APIService";
import {AuthResponse} from "../models/APIResponse/AuthResponse";
import APIResponse from "../models/APIResponse/APIResponse";
import { AuthRequest } from "@/models/APIRequest/AuthRequest";
import { useAuth } from "@/context/AuthContext";
import { ServiceCallback } from "@/models/ServiceCallback";

const ClassifierParamService = {

    async saveClassifierParam(): Promise<APIResponse<AuthResponse>> {
        const response = await APIService.get<APIResponse<AuthResponse>>("/model/classifier/save_param");
        if(response.data.status == 200 && response.data.data) {
        } else {
        }
        return response.data;
    }
};

export default ClassifierParamService;