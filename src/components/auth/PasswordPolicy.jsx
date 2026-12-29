export function BreachedPasswordNote() {
  return (
    <p className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
      This password may have appeared in a data breach. Choose a different password.
    </p>
  );
}

export function PasswordRequirements({ id, rules = [] }) {
  if (!rules.length) return null;
  return (
    <ul id={id} className="space-y-1 text-xs text-muted-foreground">
      {rules.map((rule) => (
        <li key={rule.code} aria-invalid={!rule.met}>
          {rule.met ? "✓" : "•"} {rule.label}
        </li>
      ))}
    </ul>
  );
}
