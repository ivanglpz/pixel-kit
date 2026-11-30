import { gateReasonFor, type GateAction } from "../utils/accountGate";
import { useEditorMode } from "./EditorModeContext";

const NO_ACTION = () => undefined;

export interface AccountGate {
  readonly isGuest: boolean;
  readonly runOrGate: (action: GateAction, run: () => void) => void;
  readonly requestAccount: (action: GateAction) => void;
}

export function useAccountGate(): AccountGate {
  const mode = useEditorMode();

  const isGuest = mode !== null && mode.kind === "guest";

  const runOrGate = (action: GateAction, run: () => void) => {
    if (mode === null || mode.kind === "cloud") {
      run();
      return;
    }
    const reason = gateReasonFor(mode.kind, action);
    if (reason === null) {
      run();
      return;
    }
    mode.requestAccount(reason);
  };

  const requestAccount = (action: GateAction) => runOrGate(action, NO_ACTION);

  return { isGuest, runOrGate, requestAccount };
}
