/**
 * The signed-in administrator. There is no login yet, so it comes from config
 * (VITE_USER_NAME) and is sent as X-Actor with decisions. With real
 * authentication this would come from the session instead.
 */
export const currentUser = {
  name: import.meta.env.VITE_USER_NAME || 'Jordan Lee',
  role: 'Access request administrator',
};
