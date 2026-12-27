/** Whether the page is one of the given paths, or below one of them. */
export const isInSection = (pathname: string, paths: string[]) =>
  paths.some(
    (path) =>
      pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)),
  );
