export interface Round {
  round_id: string;
  round_number: number;
  status: "active" | "completed" | string;
  created_at: number;
  completed_at?: number | null;
}

export interface Scenario {
  id: string;
  name: string;
  description?: string;
  status: "active" | "completed" | string;
  created_at: number;
  completed_at?: number | null;
  rounds: Round[];
}
