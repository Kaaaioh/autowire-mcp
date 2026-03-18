import { DiagramBuilder } from "./builder/DiagramBuilder.js";

const builder = new DiagramBuilder();

try {
    console.log("Creating nodes...");
    builder.create_node({ id: "MOD1", kind: "module", label: "Main Module" });
    builder.create_node({ id: "SENS1", kind: "sensor", label: "Temp Sensor" });

    console.log("Adding connectors...");
    builder.add_connector({ 
        node: "MOD1", 
        name: "J1", 
        side: "left", 
        pins: ["1", "2", "3"] 
    });
    builder.add_connector({ 
        node: "SENS1", 
        name: "default", 
        pins: ["A", "B"] 
    });

    console.log("Connecting...");
    builder.connect({
        id: "NET1",
        from: { node: "MOD1", connector: "J1", pin: "1" },
        to: { node: "SENS1", connector: "default", pin: "A" }
    });

    console.log("Setting wire...");
    builder.set_wire({ net: "NET1", color: "RED", circuit: "POWER" });

    console.log("Validating...");
    builder.validate_diagram();

    console.log("Exporting .aw:");
    console.log(builder.export_aw());

    console.log("Test passed!");
} catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
}
