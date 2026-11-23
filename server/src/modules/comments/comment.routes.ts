import { Router } from "express";
import { validate } from "../../middleware/validate";
import * as c from "./comment.controller";
import { commentSchema } from "./comment.schema";

const router = Router({ mergeParams: true });

router.get("/", c.list);
router.post("/", validate(commentSchema), c.create);
router.patch("/:commentId", validate(commentSchema), c.update);
router.delete("/:commentId", c.remove);

export default router;