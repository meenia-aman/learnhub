import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import {
  LoginUserSchema,
  RefreshTokenSchema,
  RegisterUserSchema,
} from "./auth.schema.js";
import { AuthController } from "./auth.controller.js";

const router = Router();

const authController = new AuthController();

router
  .route("/register")
  .post(validate(RegisterUserSchema), authController.register);

router.route("/login").post(validate(LoginUserSchema), authController.login);

router
  .route("/refresh")
  .get(
    validate(RefreshTokenSchema, "cookies"),
    authController.refreshAccessToken,
  );

export default router;
