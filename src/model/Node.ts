import { z } from "zod";
import { Connector } from "./Connector.js";

export const NodeKindSchema = z.enum(["fuse", "sensor", "module", "ground", "power", "generic"]);
export type NodeKind = z.infer<typeof NodeKindSchema>;

export interface Node {
    id: string;
    kind: NodeKind;
    label: string;
    connectors: Connector[];
}
