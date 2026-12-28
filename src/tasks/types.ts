export interface Step {
  id: string;
  text: string;
  done: boolean;
}
export interface Task {
  id: string;
  title: string;
  day: string;
  status: "todo" | "doing" | "done";
  urgent: boolean;
  pin: boolean;
  every?: "month";
  dom?: number;
  notes: string;
  remind: string;
  repeat?: string;
  repeatDate?: string;
  ppId?: string;
  subs?: Step[];
  files?: unknown[];
}
export interface Week {
  id: string;
  tasks: Task[];
}
