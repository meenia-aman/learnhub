import { Router } from "express";
import { validate } from "@learnhub/http/middleware";
import {
  LoginUserSchema,
  RefreshTokenSchema,
  RegisterUserSchema,
} from "./auth.schema.js";
import { AuthController } from "./auth.controller.js";

const router = Router();

const authController = new AuthController();

router.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "auth-service",
    message: "auth-service working fine",
  });
});

router
  .route("/register")
  .post(validate(RegisterUserSchema), authController.register);

router.route("/login").post(validate(LoginUserSchema), authController.login);

// POST rather than GET: refreshing now rotates the stored token, and a prefetchable GET
// could rotate it behind the user's back.
router
  .route("/refresh")
  .post(
    validate(RefreshTokenSchema, "cookies"),
    authController.refreshAccessToken,
  );

export default router;
