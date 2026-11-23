import { Router } from "express";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import taskRoutes from "../tasks/task.routes";
import * as c from "./project.controller";
import { projectSchema } from "./project.schema";

const router = Router({ mergeParams: true });

router.get("/", c.list);
router.post("/", validate(projectSchema), c.create);
router.get("/:projectId", c.get);
router.patch("/:projectId", validate(projectSchema), c.update);
router.delete("/:projectId", requireRole("ADMIN"), c.remove);
router.use("/:projectId/tasks", taskRoutes);

export default router;