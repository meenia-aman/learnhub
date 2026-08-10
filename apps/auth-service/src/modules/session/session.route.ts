import { Router } from "express";
import { requireAuth } from "../../lib/auth.js";
import { requireActiveSession } from "../../middleware/auth.middleware.js";
import { validate } from "@learnhub/http/middleware";
import { SessionController } from "./session.controller.js";
import { SessionIdParamsSchema } from "./session.schema.js";

const router = Router();

const sessionController = new SessionController();

/**
 * Every session route is authenticated, and additionally requires the caller's own session
 * to still be alive — so "log out from all devices" cannot be undone by whoever is holding
 * an access token that has not expired yet.
 */
router.use(requireAuth, requireActiveSession);

router
  .route("/")
  .get(sessionController.listSessions)
  .delete(sessionController.revokeAllSessions);

router
  .route("/:sessionId")
  .delete(
    validate(SessionIdParamsSchema, "params"),
    sessionController.revokeSession,
  );

export default router;
