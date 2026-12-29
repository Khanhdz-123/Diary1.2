import { Link } from "@tanstack/react-router";

export function AuthError({ children }) {
  return children ? <p role="alert" className="text-sm text-destructive">{children}</p> : null;
}

export function AuthLink({ to, returnTo, search, ...props }) {
  const linkSearch = search ?? (returnTo ? { returnTo } : undefined);
  return <Link to={to} search={linkSearch} {...props} />;
}

export function GoogleButton({ onError }) {
  return (
    <button
      type="button"
      className="w-full rounded-md border px-4 py-2 text-sm"
      onClick={() => onError?.("Google sign-in is unavailable in this local stub.")}
    >
      Continue with Google
    </button>
  );
}

export function OrDivider() {
  return <div className="py-2 text-center text-xs uppercase text-muted-foreground">or</div>;
}

export function SubmitButton({ busy, busyLabel, children, disabled, ...props }) {
  return (
    <button
      type="submit"
      disabled={disabled || busy}
      className="w-full rounded-md bg-primary px-4 py-3 font-medium text-primary-foreground disabled:opacity-50"
      {...props}
    >
      {busy ? busyLabel : children}
    </button>
  );
}
