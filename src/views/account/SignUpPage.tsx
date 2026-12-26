import { useState } from 'react';
import { logIn, type NewAccount, type NextStep, signUp } from '../../api/account.ts';
import { CITIES, type Place } from '../../demo/cities.ts';
import { PlacePicker } from '../desks/PlacePicker.tsx';
import { PlacePin } from '../OrderMap.tsx';
import { AccountFrame, TextLink, useForm } from './AccountFrame.tsx';
import { EmailField, FormProblem, MIN_PASSWORD_LENGTH, NameField, PasswordField, SubmitButton } from './fields.tsx';

type SignUpRole = NewAccount['role'];

const ROLES: { role: SignUpRole; label: string; intro: string }[] = [
  { role: 'customer', label: 'I am hungry', intro: 'Order dinner and follow it on the map.' },
  { role: 'restaurant', label: 'I cook', intro: 'Write a menu, take orders and watch them leave the kitchen.' },
  { role: 'rider', label: 'I ride', intro: 'Go online, take the orders near you and deliver them.' },
];

export function SignUpPage({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [role, setRole] = useState<SignUpRole>('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [location, setLocation] = useState<Place>(CITIES[0]!.restaurant.place);
  const [nextStep, setNextStep] = useState<NextStep | null>(null);

  const createAccount = (): NewAccount => {
    const login = { email: email.trim(), password };
    if (role === 'customer') return { role, ...login };
    if (role === 'rider') return { role, ...login, name };
    return { role, ...login, name, location };
  };
  const { isSending, problem, submit } = useForm(
    () => signUp(createAccount()),
    async ({ next_step }) => {
      const canEnter = next_step === 'log_in' && (await logIn(email.trim(), password)).ok;
      if (canEnter) onLoggedIn();
      else setNextStep(next_step);
    },
  );

  if (nextStep) return <WhatIsNext step={nextStep} needsApproval={role !== 'customer'} />;

  return (
    <AccountFrame
      title="Create your account"
      intro={ROLES.find((option) => option.role === role)!.intro}
      ripeness={Math.min(1, password.length / MIN_PASSWORD_LENGTH)}
    >
      <form className="mt-7 grid gap-5" onSubmit={submit}>
        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="sr-only">Who are you?</legend>
          {ROLES.map((option) => (
            <label key={option.role} className="grid min-h-14 cursor-pointer place-items-center rounded-2xl border-2 border-haze px-2 text-center font-bold has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
              <input type="radio" name="role" className="sr-only" checked={role === option.role} onChange={() => setRole(option.role)} />
              {option.label}
            </label>
          ))}
        </fieldset>
        {role !== 'customer' && (
          <NameField label={role === 'rider' ? 'First name' : 'Name of the restaurant'} value={name} onChange={setName} />
        )}
        {role === 'restaurant' && (
          <div role="group" aria-label="Where is your kitchen?">
            <p className="mb-2 font-semibold">Where is your kitchen? Click on the map to move it.</p>
            <PlacePicker
              hasCities
              place={location}
              onPick={setLocation}
              pins={[{ id: 'kitchen', place: location, picture: <PlacePin kind="restaurant" label={name || 'Your kitchen'} /> }]}
            />
          </div>
        )}
        <EmailField value={email} onChange={setEmail} />
        <PasswordField isNew value={password} onChange={setPassword} />
        <FormProblem>{problem}</FormProblem>
        <SubmitButton label="Sign up" isSending={isSending} />
      </form>
      <p className="mt-6">Already have an account? <TextLink to="#/login">Log in</TextLink></p>
    </AccountFrame>
  );
}

// What someone has to do before they can log in.
export function WhatIsNext({ step, needsApproval }: { step: NextStep; needsApproval: boolean }) {
  if (step === 'confirm_email') {
    return (
      <AccountFrame title="Look into your inbox" intro="We sent you a link that works for one day. The email can land in the spam folder, so look there too.">
        {needsApproval && <p className="mt-4 text-lg">After that, an admin has to approve your account.</p>}
        <p className="mt-4"><TextLink to="#/login">Log in</TextLink></p>
      </AccountFrame>
    );
  }
  if (step === 'wait_for_approval') {
    return (
      <AccountFrame title="Almost there" intro="An admin has to approve kitchens and riders before they can log in.">
        <p className="mt-4 text-lg">Do you want to see that side too? The test login of the admin is in the README of this project.</p>
        <p className="mt-4"><TextLink to="#/login">Log in</TextLink></p>
      </AccountFrame>
    );
  }
  return (
    <AccountFrame title="All set" intro="Your account is ready.">
      <p className="mt-4"><TextLink to="#/login">Log in</TextLink></p>
    </AccountFrame>
  );
}
