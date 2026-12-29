import { Link } from "@tanstack/react-router";

export function UserNotRegistered() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">Account not registered</h1>
      <p className="text-muted-foreground">Ask the app owner for access or register an account.</p>
      <Link to="/register" className="font-medium text-primary hover:underline">Create an account</Link>
    </main>
  );
}
