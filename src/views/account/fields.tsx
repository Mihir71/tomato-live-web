import { useState } from 'react';

// The same limits as in the backend.
export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 200;
const MAX_EMAIL_LENGTH = 254;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;

const FIELD_STYLE = 'mt-1.5 block h-14 w-full rounded-2xl border-2 border-haze bg-white px-4 text-lg outline-offset-0 focus:border-ink';

type FieldProps = { value: string; onChange: (value: string) => void };

export function EmailField({ value, onChange }: FieldProps) {
  return (
    <label className="font-semibold">
      Email
      <input
        name="email"
        type="email"
        autoComplete="username"
        required
        maxLength={MAX_EMAIL_LENGTH}
        className={FIELD_STYLE}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function NameField({ label, value, onChange }: FieldProps & { label: string }) {
  return (
    <label className="font-semibold">
      {label}
      <input
        name="name"
        autoComplete="off"
        required
        minLength={MIN_NAME_LENGTH}
        maxLength={MAX_NAME_LENGTH}
        className={FIELD_STYLE}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function PasswordField({ value, onChange, isNew = false }: FieldProps & { isNew?: boolean }) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div>
      <div className="flex items-end justify-between">
        <label htmlFor="password" className="font-semibold">{isNew ? 'New password' : 'Password'}</label>
        <button
          type="button"
          className="-my-2.5 min-h-11 px-1 font-semibold text-tomato-deep underline-offset-4 hover:underline"
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          onClick={() => setIsVisible(!isVisible)}
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      </div>
      <input
        id="password"
        name="password"
        type={isVisible ? 'text' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        required
        minLength={isNew ? MIN_PASSWORD_LENGTH : undefined}
        maxLength={MAX_PASSWORD_LENGTH}
        aria-describedby={isNew ? 'password-hint' : undefined}
        className={FIELD_STYLE}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {isNew && (
        <p id="password-hint" className="mt-2 text-quiet">
          At least {MIN_PASSWORD_LENGTH} characters. This is a demo, so choose one that you use nowhere else.
        </p>
      )}
    </div>
  );
}

export function FormProblem({ children }: { children: string | null }) {
  return (
    <p role="alert" className={children ? 'rounded-2xl bg-blush px-4 py-3 font-semibold text-tomato-deep' : 'sr-only'}>
      {children}
    </p>
  );
}

export function SubmitButton({ label, isSending }: { label: string; isSending: boolean }) {
  return (
    <button type="submit" className="min-h-16 rounded-full bg-tomato px-6 text-xl font-bold text-white hover:bg-tomato-deep disabled:bg-tomato-deep" disabled={isSending}>
      {isSending ? 'One moment' : label}
    </button>
  );
}
