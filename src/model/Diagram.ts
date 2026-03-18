import { Node } from "./Node.js";
import { Net } from "./Net.js";

export interface Diagram {
    nodes: Node[];
    nets: Net[];
}
