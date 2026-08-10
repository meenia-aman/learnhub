import argon2 from "argon2";

/**
 * @description Hashes a plaintext password for storage.
 *
 * Stays in auth-service rather than moving to a package: only the service that owns the
 * `User` table ever hashes a password, and making this shared would invite another service
 * to write to that table.
 *
 * @param password - The plaintext password.
 * @returns The argon2 encoded hash, which embeds its own salt and parameters.
 */
export const hashPassword = async (password: string): Promise<string> =>
  argon2.hash(password);

/**
 * @description Checks a plaintext password against a stored hash.
 *
 * @param hash - The stored argon2 hash.
 * @param password - The plaintext password to check.
 * @returns `true` when the password matches.
 */
export const comparePassword = async (
  hash: string,
  password: string,
): Promise<boolean> => argon2.verify(hash, password);
