import { Router } from "express";
import authRouter from "../modules/auth/auth.route.js";
import sessionRouter from "../modules/session/session.route.js";

const router = Router();

router.use("/v1/auth", authRouter);
router.use("/v1/auth/sessions", sessionRouter);

export default router;
