export type Direction = "buy" | "sell";

export type RunningByDirection = Record<Direction, boolean>;

export function setDirectionRunning(
    state: RunningByDirection,
    direction: Direction,
    running: boolean
): RunningByDirection {
    return { ...state, [direction]: running };
}

export function isDirectionRunning(
    state: RunningByDirection,
    direction: Direction
): boolean {
    return state[direction];
}

/** True only when this direction transitioned from running to idle. */
export function shouldAnnounceCompletion(
    state: RunningByDirection,
    direction: Direction,
    serverRunning: boolean | undefined
): boolean {
    return serverRunning === false && state[direction] === true;
}

/** True only when this direction is newly observed as running. */
export function shouldMarkRunning(
    state: RunningByDirection,
    direction: Direction,
    serverRunning: boolean | undefined
): boolean {
    return serverRunning === true && state[direction] === false;
}