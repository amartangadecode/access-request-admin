/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Access Requests service root. Default http://localhost:4000. */
  readonly VITE_API_URL?: string;
  /** Name of the current user (there is no login yet). */
  readonly VITE_USER_NAME?: string;
}
