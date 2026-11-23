import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as c from "./task.controller";
import { createTaskSchema, updateTaskSchema } from "./task.schema";

const router = Router({ mergeParams: true });

router.get("/", c.list);
router.post("/", validate(createTaskSchema), c.create);
router.get("/:taskId", c.get);
router.patch("/:taskId", validate(updateTaskSchema), c.update);
router.delete("/:taskId", c.remove);

export default router;