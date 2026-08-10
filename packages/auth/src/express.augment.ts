import type { AuthenticatedUser } from "@learnhub/contracts";

/**
 * @packageDocumentation
 * Adds the fields this package writes onto `express.Request`.
 *
 * This is deliberately a real `.ts` module rather than a `.d.ts`. `tsc` copies neither
 * `.d.ts` files nor anything else it does not compile into `dist/`, so an ambient
 * declaration written here would vanish from the published package and `req.user` would
 * silently go back to `any` — or to a type error — in every consumer. As a `.ts` file it is
 * compiled like everything else: `dist/express.augment.d.ts` carries the augmentation and
 * `dist/express.augment.js` is a trivial empty module that {@link index} imports for its
 * side effect.
 */

declare global {
  namespace Express {
    interface Request {
      /**
       * The authenticated caller, attached by `requireAuth`.
       *
       * Optional because it is absent on every request that has not passed through
       * `requireAuth` yet — which includes every request, at the point express hands it to
       * the first middleware. Read it with `getAuthUser(req)` rather than `req.user!`, so a
       * route mounted without `requireAuth` fails loudly instead of dereferencing
       * `undefined`.
       */
      user?: AuthenticatedUser;

      /**
       * Correlation id for this request, if a request-id middleware set one.
       *
       * Declared here rather than in `@learnhub/http` so that both packages agree on the
       * type; nothing in this package assigns it.
       */
      requestId?: string;
    }
  }
}

// `moduleDetection: "force"` already makes this a module, but the explicit export keeps the
// intent obvious: without module scope, `declare global` would be a redeclaration of the
// global `Express` namespace rather than an augmentation of it.
export {};
