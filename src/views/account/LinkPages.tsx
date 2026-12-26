import { useState } from 'react';
import { askForNewPassword, confirmEmail, type NextStep, saveNewPassword } from '../../api/account.ts';
import { AccountFrame, TextLink, useForm } from './AccountFrame.tsx';
import { EmailField, FormProblem, MIN_PASSWORD_LENGTH, PasswordField, SubmitButton } from './fields.tsx';
import { WhatIsNext } from './SignUpPage.tsx';

export function ForgotPage() {
  const [email, setEmail] = useState('');
  const [isSent, setIsSent] = useState(false);
  const { isSending, problem, submit } = useForm(() => askForNewPassword(email.trim()), () => setIsSent(true));

  if (isSent) {
    return (
      <AccountFrame title="Look into your inbox" intro="If this email has an account, a link is on its way. It works for one hour. Look in the spam folder too.">
        <p className="mt-4"><TextLink to="#/login">Log in</TextLink></p>
      </AccountFrame>
    );
  }
  return (
    <AccountFrame title="Forgot your password?" intro="We send you a link to choose a new one.">
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <EmailField value={email} onChange={setEmail} />
        <FormProblem>{problem}</FormProblem>
        <SubmitButton label="Send the link" isSending={isSending} />
      </form>
      <p className="mt-6"><TextLink to="#/login">Log in</TextLink></p>
    </AccountFrame>
  );
}

// The link in the email leads here. Some mail programs open links by themselves, so a person has to press the button.
export function ConfirmPage({ token }: { token: string }) {
  const [nextStep, setNextStep] = useState<NextStep | null>(null);
  const { isSending, problem, submit } = useForm(() => confirmEmail(token), ({ next_step }) => setNextStep(next_step));

  if (nextStep) return <WhatIsNext step={nextStep} needsApproval={false} />;
  return (
    <AccountFrame title="Is this your email?" intro="Press the button to finish your account.">
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <FormProblem>{problem}</FormProblem>
        <SubmitButton label="Yes, confirm it" isSending={isSending} />
      </form>
      {problem && <p className="mt-6">Log in to get a new link. <TextLink to="#/login">Log in</TextLink></p>}
    </AccountFrame>
  );
}

export function ResetPage({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [nextStep, setNextStep] = useState<NextStep | null>(null);
  const { isSending, problem, submit } = useForm(() => saveNewPassword(token, password), ({ next_step }) => setNextStep(next_step));

  if (nextStep) return <WhatIsNext step={nextStep} needsApproval={false} />;
  return (
    <AccountFrame title="Choose a new password" intro="The old one stops working at once." ripeness={Math.min(1, password.length / MIN_PASSWORD_LENGTH)}>
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <PasswordField isNew value={password} onChange={setPassword} />
        <FormProblem>{problem}</FormProblem>
        <SubmitButton label="Save it" isSending={isSending} />
      </form>
      {problem && <p className="mt-6"><TextLink to="#/forgot">Ask for a new link</TextLink></p>}
    </AccountFrame>
  );
}
