import type { Diagram } from "../model/Diagram.js";
import type { Node, NodeKind } from "../model/Node.js";
import type { Connector } from "../model/Connector.js";
import type { Net } from "../model/Net.js";
import { Endpoint } from "../model/Endpoint.js";

export class DiagramBuilder {

    private diagram: Diagram = {
        nodes: [],
        nets: []
    }

    createNode(node: Node) {
        this.diagram.nodes.push(node)
    }

    addConnector(nodeId: string, connector: Connector) {

        const node = this.diagram.nodes.find(node_ => node_.id === nodeId)

        if (!node) throw new Error("node not found")

        node.connectors.push(connector)
    }

    connect(params: {
        id: string
        from: Endpoint
        to: Endpoint
    }) {

        const exists = this.getNet(params.id)

        if (exists) {
            throw new Error(`net '${params.id}' already exists`)
        }

        const net: Net = {
            id: params.id,
            from: { ...params.from },
            to: [{ ...params.to }]
        }

        this.diagram.nets.push(net)

        return net
    }

    getNode(id: string) {
        return this.diagram.nodes.find(n => n.id === id)
    }

    getNet(id: string) {
        return this.diagram.nets.find(n => n.id === id)
    }

    getDiagram() {
        return this.diagram
    }

    create_node(params: {
        id: string
        kind: NodeKind
        label: string
    }) {

        const exists = this.diagram.nodes.find(n => n.id === params.id)

        if (exists) {
            throw new Error(`node '${params.id}' already exists`)
        }

        const node: Node = {
            id: params.id,
            kind: params.kind,
            label: params.label,
            connectors: []
        }

        this.diagram.nodes.push(node)

        return node
    }

    add_connector(params: {
        node: string
        name: string
        side?: "left" | "right"
        pins: string[]
    }) {

        const node = this.getNode(params.node)

        if (!node) {
            throw new Error(`node '${params.node}' not found`)
        }

        if (node.kind === "fuse") {
            throw new Error("fuse cannot have connectors")
        }

        const exists = node.connectors.find(c => c.name === params.name)

        if (exists) {
            throw new Error(`connector '${params.name}' already exists`)
        }

        node.connectors.push({
            name: params.name,
            side: params.side,
            pins: params.pins
        })

        return node
    }

    set_wire(params: {
        net: string
        color: string
        circuit: string
    }) {

        const net = this.getNet(params.net)

        if (!net) {
            throw new Error(`net '${params.net}' not found`)
        }

        net.wire = {
            color: params.color,
            circuit: params.circuit
        }

        return net
    }

    validate_diagram() {

        const errors: string[] = []

        for (const node of this.diagram.nodes) {

            if (node.kind === "fuse" && node.connectors.length > 0) {
                errors.push(`fuse '${node.id}' cannot have connectors`)
            }

            if (node.kind === "sensor") {

                const pins =
                    node.connectors.flatMap(c => c.pins)

                if (pins.length !== 2) {
                    errors.push(`sensor '${node.id}' must have 2 pins`)
                }

            }

        }

        for (const net of this.diagram.nets) {
            if (!net.from) {
                errors.push(`net '${net.id}' is missing source endpoint`)
                continue
            }
            if (!net.to || net.to.length === 0) {
                errors.push(`net '${net.id}' must have at least one target endpoint`)
                continue
            }
            const allEndpoints = [net.from, ...net.to]
            for (const ep of allEndpoints) {
                const node = this.getNode(ep.node)
                if (!node) {
                    errors.push(`node '${ep.node}' (used in net '${net.id}') not found`)
                }
            }
            if (net.wire && !net.wire.circuit) {
                errors.push(`net '${net.id}' missing circuit name`)
            }
        }
        if (errors.length > 0) {
            throw new Error(errors.join("\n"))
        }
        return true
    }

    export_aw(): string {

        const lines: string[] = []

        for (const node of this.diagram.nodes) {

            const header = `node ${node.id} : ${node.kind} "${node.label}" {`

            lines.push(header)

            for (const conn of node.connectors) {

                const side = conn.side ? ` ${conn.side}` : ""

                lines.push(
                    `  conn ${conn.name}${side} pins { ${conn.pins.join(" ")} }`
                )

            }

            lines.push("}")
            lines.push("")

        }

        for (const net of this.diagram.nets) {
            lines.push(`net ${net.id}: {`)

            const from =
                `${net.from.node}.${net.from.connector || "default"}.${net.from.pin || "1"}`

            if (net.to.length === 1) {
                const single =
                    `${net.to[0].node}.${net.to[0].connector || "default"}.${net.to[0].pin || "1"}`
                lines.push(`  ${from} -> ${single}`)
            } else {
                const targets = net.to.map(ep =>
                    `${ep.node}.${ep.connector || "default"}.${ep.pin || "1"}`
                )
                lines.push(`  ${from} -> { ${targets.join(", ")} }`)
            }

            if (net.wire) {
                lines.push(
                    `  wire color ${net.wire.color.toLowerCase()} circuit ${net.wire.circuit}`
                )
            }

            lines.push("}")
            lines.push("")
        }

        return lines.join("\n")
    }

    add_branch(params: {
        id: string
        to: Endpoint
    }) {
        const net = this.getNet(params.id)

        if (!net) {
            throw new Error(`net '${params.id}' not found`)
        }

        net.to.push({ ...params.to })

        return net
    }

    reset() {
        this.diagram = {
            nets: [],
            nodes: []
        }
    }
}
