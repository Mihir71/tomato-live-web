import { useState } from 'react';
import { logIn } from '../../api/account.ts';
import { AccountFrame, TextLink, useForm } from './AccountFrame.tsx';
import { Problem } from '../Problem.tsx';
import { EmailField, PasswordField, SubmitButton } from './fields.tsx';

// After a login, App shows the page of this person instead.
export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { isSending, problem, submit } = useForm(() => logIn(email, password));

  return (
    <AccountFrame title="Welcome back" intro="Every browser tab has its own login, so you can be the customer here and the rider in the next tab.">
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <PasswordField value={password} onChange={setPassword} />
        <Problem>{problem}</Problem>
        <SubmitButton label="Log in" isSending={isSending} />
      </form>
      <p className="mt-6">New here? <TextLink to="#/signup">Create an account</TextLink></p>
      <p><TextLink to="#/forgot">Forgot your password?</TextLink></p>
      <p><TextLink to="#/">Try it without an account</TextLink></p>
    </AccountFrame>
  );
}
