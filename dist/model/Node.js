import { z } from "zod";
export const NodeKindSchema = z.enum(["fuse", "sensor", "module", "ground", "power", "generic"]);
