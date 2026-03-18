import { randomUUID } from "node:crypto"
import express from "express"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js"
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"
import { hostHeaderValidation } from "@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js"
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js"
import { z } from "zod"

import { DiagramBuilder } from "./builder/DiagramBuilder.js"
import { detectPinColumns } from "./utils/detectPinColumns.js"
import { NodeKindSchema } from "./model/Node.js"

function registerTools(server: McpServer, builder: DiagramBuilder) {
    server.registerTool(
        "create_node",
        {
            description: "Create a node in the diagram",
            inputSchema: z.object({
                id: z.string(),
                kind: NodeKindSchema,
                label: z.string()
            })
        },
        async ({ id, kind, label }) => {
            try {
                builder.create_node({ id, kind, label })
                return {
                    content: [{ type: "text", text: `node ${id} created` }]
                }
            } catch (error: any) {
                return {
                    isError: true,
                    content: [{ type: "text", text: error.message }]
                }
            }
        }
    )

    server.registerTool(
        "add_connector",
        {
            description: "Add a connector to an existing node",
            inputSchema: z.object({
                node: z.string(),
                name: z.string(),
                side: z.enum(["left", "right"]).optional(),
                pins: z.array(z.string())
            })
        },
        async ({ node, name, side, pins }) => {
            try {
                builder.add_connector({ node, name, side, pins })
                return {
                    content: [{ type: "text", text: `connector ${name} added to node ${node}` }]
                }
            } catch (error: any) {
                return {
                    isError: true,
                    content: [{ type: "text", text: error.message }]
                }
            }
        }
    )

    server.registerTool(
        "connect",
        {
            description: "Create a net between two endpoints",
            inputSchema: z.object({
                id: z.string(),
                from: z.object({
                    node: z.string(),
                    connector: z.string().optional(),
                    pin: z.string().optional()
                }),
                to: z.object({
                    node: z.string(),
                    connector: z.string().optional(),
                    pin: z.string().optional()
                })
            })
        },
        async ({ id, from, to }) => {
            try {
                builder.connect({
                    id,
                    from: { node: from.node, connector: from.connector, pin: from.pin },
                    to: { node: to.node, connector: to.connector, pin: to.pin }
                })

                return {
                    content: [{ type: "text", text: `net '${id}' created` }]
                }
            } catch (error: any) {
                return { isError: true, content: [{ type: "text", text: error.message }] }
            }
        }
    )

    server.registerTool(
        "add_branch",
        {
            description: "Add a branch (junction) to an existing net, keeping the same source endpoint",
            inputSchema: z.object({
                id: z.string(),
                to: z.object({
                    node: z.string(),
                    connector: z.string().optional(),
                    pin: z.string().optional()
                })
            })
        },
        async ({ id, to }) => {
            try {
                builder.add_branch({
                    id,
                    to: { node: to.node, connector: to.connector, pin: to.pin }
                })

                return {
                    content: [{ type: "text", text: `branch added to net '${id}'` }]
                }
            } catch (error: any) {
                return { isError: true, content: [{ type: "text", text: error.message }] }
            }
        }
    )

    server.registerTool(
        "set_wire",
        {
            description: "Set wire color and circuit for a specific net",
            inputSchema: z.object({
                net: z.string(),
                color: z.string(),
                circuit: z.string()
            })
        },
        async ({ net, color, circuit }) => {
            try {
                builder.set_wire({ net, color, circuit })
                return {
                    content: [{ type: "text", text: `wire set for net ${net}` }]
                }
            } catch (error: any) {
                return {
                    isError: true,
                    content: [{ type: "text", text: error.message }]
                }
            }
        }
    )

    server.registerTool(
        "export_aw",
        {
            description: "Export the current diagram to .aw format",
            inputSchema: z.object({})
        },
        async () => {
            try {
                const aw = builder.export_aw()
                return {
                    content: [{ type: "text", text: aw }]
                }
            } catch (error: any) {
                return {
                    isError: true,
                    content: [{ type: "text", text: error.message }]
                }
            }
        }
    )

    server.registerTool(
        "validate_diagram",
        {
            description: "Validate the current diagram structure",
            inputSchema: z.object({})
        },
        async () => {
            try {
                builder.validate_diagram()
                return {
                    content: [{ type: "text", text: "diagram valid" }]
                }
            } catch (error: any) {
                return {
                    isError: true,
                    content: [{ type: "text", text: error.message }]
                }
            }
        }
    )

    server.registerTool(
        "reset_diagram",
        {
            description: "Reset the diagram state (clears all nodes and nets)",
            inputSchema: z.object({})
        },
        async () => {
            builder.reset()
            return {
                content: [{ type: "text", text: "diagram reset" }]
            }
        }
    )

    server.registerTool(
        "get_diagram_state",
        {
            description: "Return the current internal state of the diagram as JSON",
            inputSchema: z.object({})
        },
        async () => {
            const state = builder.getDiagram()
            return {
                content: [{ type: "text", text: JSON.stringify(state, null, 4) }]
            }
        }
    )

    server.registerTool(
        "detect_abs_module_pin_columns",
        {
            description: "Detect ABS module pin columns from x coordinates",
            inputSchema: z.object({
                pins: z.array(
                    z.object({
                        pin: z.string(),
                        x: z.number()
                    })
                )
            })
        },
        async ({ pins }) => {
            const result = detectPinColumns(pins)
            return {
                content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
            }
        }
    )
}

function createServer() {
    const server = new McpServer({
        name: "autowire-mcp",
        version: "1.0.0"
    })

    const builder = new DiagramBuilder()
    registerTools(server, builder)

    return server
}

async function runStdioServer() {
    const server = createServer()
    const transport = new StdioServerTransport()
    await server.connect(transport)
    console.error("AutoWire MCP server running on stdio")
}

async function runSseServer() {
    const host = process.env.HOST ?? "0.0.0.0"
    // const allowedHosts = process.env.ALLOWED_HOSTS
    //     ? process.env.ALLOWED_HOSTS.split(",").map((item) => item.trim()).filter(Boolean)
    //     : undefined
    const app = express()
    app.use(express.json())
    // if (allowedHosts && allowedHosts.length > 0) {
        app.use(hostHeaderValidation(['localhost', 'autowire.onrender.com', 'autowire-mcp.vercel.app', 'autowire-mcp.oficinabrasil.com.br']))
    // }
    const sseTransports: Record<string, SSEServerTransport> = {}
    const streamableTransports: Record<string, StreamableHTTPServerTransport> = {}
    const port = Number(process.env.PORT ?? "3001")

    app.all("/mcp", async (req, res) => {
        try {
            const sessionHeader = req.headers["mcp-session-id"]
            const sessionId = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader
            let transport: StreamableHTTPServerTransport | undefined

            if (sessionId && streamableTransports[sessionId]) {
                transport = streamableTransports[sessionId]
            } else if (!sessionId && req.method === "POST" && isInitializeRequest(req.body)) {
                let createdTransport: StreamableHTTPServerTransport
                createdTransport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => randomUUID(),
                    onsessioninitialized: (sid) => {
                        streamableTransports[sid] = createdTransport
                    },
                    allowedHosts: ['localhost', 'autowire.onrender.com', 'autowire-mcp.vercel.app', 'autowire-mcp.oficinabrasil.com.br']
                })

                createdTransport.onclose = () => {
                    const sid = createdTransport.sessionId
                    if (sid) {
                        delete streamableTransports[sid]
                    }
                }

                const server = createServer()
                await server.connect(createdTransport)
                transport = createdTransport
            } else {
                res.status(400).json({
                    jsonrpc: "2.0",
                    error: {
                        code: -32000,
                        message: "Bad Request: No valid Streamable HTTP session",
                        sessionHeader,
                        sessionId
                    },
                    id: null
                })
                return
            }

            await transport.handleRequest(req, res, req.body)
        } catch (error) {
            console.error("Error handling Streamable HTTP request:", error)
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: "2.0",
                    error: {
                        code: -32603,
                        message: "Internal server error"
                    },
                    id: null
                })
            }
        }
    })

    app.get("/sse", async (_req, res) => {
        try {
            const transport = new SSEServerTransport("/messages", res)
            const sessionId = transport.sessionId
            sseTransports[sessionId] = transport

            transport.onclose = () => {
                delete sseTransports[sessionId]
            }

            const server = createServer()
            await server.connect(transport)
            console.error(`SSE session established: ${sessionId}`)
        } catch (error) {
            console.error("Error establishing SSE stream:", error)
            if (!res.headersSent) {
                res.status(500).send("Error establishing SSE stream")
            }
        }
    })

    app.post("/messages", async (req, res) => {
        const sessionId = req.query.sessionId
        if (typeof sessionId !== "string") {
            res.status(400).send("Missing sessionId parameter")
            return
        }

        const transport = sseTransports[sessionId]
        if (!transport) {
            res.status(404).send("Session not found")
            return
        }

        try {
            await transport.handlePostMessage(req, res, req.body)
        } catch (error) {
            console.error("Error handling POST /messages:", error)
            if (!res.headersSent) {
                res.status(500).send("Error handling request")
            }
        }
    })

    await new Promise<void>((resolve, reject) => {
        const server = app.listen(port, host, (error?: Error) => {
            if (error) {
                reject(error)
                return
            }

            console.error(`AutoWire MCP server running on SSE at http://${host}:${port}/sse`)
            console.error(`AutoWire MCP server running on Streamable HTTP at http://${host}:${port}/mcp`)
            resolve()
        })

        server.on("error", reject)
    })
}

async function main() {
    const transportMode = (process.env.MCP_TRANSPORT ?? "sse").toLowerCase()

    if (transportMode === "sse") {
        await runSseServer()
        return
    }

    if (transportMode === "stdio") {
        await runStdioServer()
        return
    }

    throw new Error(`Unsupported MCP_TRANSPORT "${transportMode}". Use "stdio" or "sse".`)
}

main().catch((error) => {
    console.error("Fatal error in main():", error)
    process.exit(1)
})
