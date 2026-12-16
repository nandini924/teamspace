import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as c from "./ai.controller";
import { pingSchema } from "./ai.schema";

const router = Router({ mergeParams: true });

router.post("/ping", validate(pingSchema), c.ping);
router.get("/usage", c.usage);
router.post("/tasks/:taskId/summary", c.summarize);

export default router;