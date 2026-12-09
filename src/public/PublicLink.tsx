import { Link, useLocation, type LinkProps } from "react-router-dom";
import { findPublicPage, publicHref } from "./pages";

export default function PublicLink({ to, ...props }: LinkProps) {
  const { pathname } = useLocation();
  const language = findPublicPage(pathname)?.language ?? "en";
  return (
    <Link
      {...props}
      to={typeof to === "string" ? publicHref(to, language) : to}
    />
  );
}
