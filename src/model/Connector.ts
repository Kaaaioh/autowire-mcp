export interface Connector {
    name: string;
    side?: "left" | "right";
    pins: string[];
}
