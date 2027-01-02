import APIResponse from "@/models/APIResponse/APIResponse";
import { Scenario } from "@/models/domain/Scenario";
import HandleAxiosException from "@/util/HandleAxiosExcption";
import APIService from "./APIService";

export interface CreateScenarioPayload {
  name: string;
  description?: string;
}

const ScenarioService = {
  async getAllScenarios(): Promise<APIResponse<Scenario[]>> {
    try {
      const response = await APIService.get<APIResponse<Scenario[]>>("/scenarios");
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: undefined,
          });
        });
      });
    }
  },

  async getActiveScenario(): Promise<APIResponse<Scenario | null>> {
    try {
      const response = await APIService.get<APIResponse<Scenario | null>>("/scenarios/active");
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: null,
          });
        });
      });
    }
  },

  async getScenarioById(scenarioId: string): Promise<APIResponse<Scenario>> {
    try {
      const response = await APIService.get<APIResponse<Scenario>>(`/scenarios/${scenarioId}`);
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: undefined,
          });
        });
      });
    }
  },

  async createScenario(payload: CreateScenarioPayload): Promise<APIResponse<Scenario>> {
    try {
      const response = await APIService.post<APIResponse<Scenario>>("/scenarios", payload);
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: undefined,
          });
        });
      });
    }
  },

  async createRound(scenarioId: string, roundNumber?: number): Promise<APIResponse<Scenario>> {
    try {
      const response = await APIService.post<APIResponse<Scenario>>(
        `/scenarios/${scenarioId}/rounds`,
        roundNumber !== undefined ? { round_number: roundNumber } : {}
      );
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: undefined,
          });
        });
      });
    }
  },

  async renameScenario(
    scenarioId: string,
    payload: CreateScenarioPayload
  ): Promise<APIResponse<Scenario>> {
    try {
      const response = await APIService.patch<APIResponse<Scenario>>(
        `/scenarios/${scenarioId}`,
        payload
      );
      return response.data;
    } catch (exception) {
      return new Promise((resolve) => {
        HandleAxiosException(exception, (result) => {
          resolve({
            status: result.status,
            message: result.message,
            data: undefined,
          });
        });
      });
    }
  },
};

export default ScenarioService;
