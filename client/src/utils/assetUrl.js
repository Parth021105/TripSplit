/**
 * Resolves relative server asset paths (like /uploads/receipt.jpg) against
 * VITE_API_URL in production so images load from the backend host instead of Vercel.
 */
export function resolveAssetUrl(assetPath) {
  if (!assetPath) return '';
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (!apiUrl) return assetPath; // Dev mode uses Vite /uploads proxy
  const backendOrigin = apiUrl.replace(/\/api\/?$/, '');
  return `${backendOrigin}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
}
