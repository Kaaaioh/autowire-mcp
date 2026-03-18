import { Endpoint } from "./Endpoint.js";

export interface Wire {
    color: string;
    circuit: string;
}

export interface Net {
    id: string;
    from: Endpoint;
    to: Endpoint[];
    wire?: Wire;
}
