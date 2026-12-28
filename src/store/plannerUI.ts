import { ui } from "../runtime.js";
interface PlannerUI {
  edit: string | null;
  editSub?: string | null;
  open: string | null;
  /** что раскрыто в строке настроек задачи */
  pop?: { id: string; kind: string } | null;
  focus: string | null;
  dragId: string | null;
  dragAt?: number;
  dragPending?: boolean;
  drafts: Record<string, string>;
  subDrafts: Record<string, string>;
  /** день и задача, открытые в «Рабочем» */
  wDay?: string;
  wTask?: string;
  pView: string;
  pAnchor: string;
  calOff?: number;
  pSel: string;
}
// Read after session bootstrap, not during cyclic module initialization.
export function plannerUI(): PlannerUI {
  return ui;
}
