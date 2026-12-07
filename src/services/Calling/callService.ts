
import { webSocketService } from "../../Axios/webSocketService";
import type { CallSignal } from "../../types/calling.types";


class CallService {
    private readonly destination = "/app/call.signal";

    sendSignal(payload: CallSignal): void {
        if (!webSocketService.getConnectedStatus()) {
            console.error("Cannot send call signal: WebSocket disconnected");
            return;
        }

        console.log("Sending call signal:", payload);

        webSocketService.publish(this.destination, payload);
    }
}

export const callService = new CallService();
