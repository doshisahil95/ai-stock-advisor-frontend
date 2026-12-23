export type Direction = "buy" | "sell";

/** True when this direction is running on the server or its start request is pending. */
export function isRunActive(
    serverRunning: boolean,
    mutationPending: boolean,
    pendingDirection: Direction | undefined,
    direction: Direction
): boolean {
    return (
        serverRunning ||
        (mutationPending && pendingDirection === direction)
    );
}

/** True only on a running -> idle transition for a known direction. */
export function shouldAnnounceCompletion(
    wasRunning: boolean,
    isRunning: boolean
): boolean {
    return wasRunning && !isRunning;
}
