import path from 'node:path';

// Resolve a URL-relative static file under the document root on Windows and POSIX.
// A relative path check avoids comparing Windows backslashes with UNIX slashes.
export function resolveStaticPath(root, requested, implementation = path) {
  if (typeof requested !== 'string' || requested.length === 0 || requested.includes('\0') || /[\\:]/.test(requested)) return null;
  if (implementation.isAbsolute(requested)) return null;
  const target = implementation.resolve(root, requested);
  const relative = implementation.relative(root, target);
  if (!relative || relative === '..' || relative.startsWith('..' + implementation.sep) || implementation.isAbsolute(relative)) return null;
  return target;
}
