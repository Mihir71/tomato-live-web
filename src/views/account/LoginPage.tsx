import { useState } from 'react';
import { logIn } from '../../api/account.ts';
import { AccountFrame, TextLink, useForm } from './AccountFrame.tsx';
import { EmailField, FormProblem, PasswordField, SubmitButton } from './fields.tsx';

export function LoginPage({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { isSending, problem, submit } = useForm(() => logIn(email.trim(), password), onLoggedIn);

  return (
    <AccountFrame title="Welcome back" intro="Every browser tab has its own login, so you can be the customer here and the rider in the next tab.">
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} />
        <FormProblem>{problem}</FormProblem>
        <SubmitButton label="Log in" isSending={isSending} />
      </form>
      <p className="mt-6">New here? <TextLink to="#/signup">Create an account</TextLink></p>
      <p><TextLink to="#/forgot">Forgot your password?</TextLink></p>
      <p><TextLink to="#/">Try it without an account</TextLink></p>
    </AccountFrame>
  );
}
