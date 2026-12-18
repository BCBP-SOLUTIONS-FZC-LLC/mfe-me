// Where /me starts in a URL, for links that must work in the shell and standalone.
/**
 * Where /me starts in the current URL (`/t/acme/me` in the shell, `/me` under the standalone router's basename).
 * The tabs link from there, not relative to the route: this layout sits under a splat route (`/me/*`), and a
 * relative link would be resolved against the part of the path the splat matched.
 */
export function meBase(pathname: string): string {
  const match = /^(.*?\/me)(?:\/|$)/.exec(pathname)
  return match ? match[1]! : '/me'
}
