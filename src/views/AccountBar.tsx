import { accountStore } from '../api/account.ts';
import { useStore } from '../store.ts';

const LINK_STYLE = 'flex min-h-11 items-center rounded-full px-4.5 font-bold';

export function AccountBar() {
  const { account } = useStore(accountStore);
  return (
    <nav className="z-10 flex items-center gap-1 justify-self-end lg:absolute lg:top-5 lg:right-[5vw]" aria-label="Account">
      {account ? (
        <a href="#/desk" className={`${LINK_STYLE} bg-white text-tomato-deep`}>Open my page</a>
      ) : (
        <>
          <a href="#/login" className={`${LINK_STYLE} hover:underline`}>Log in</a>
          <a href="#/signup" className={`${LINK_STYLE} bg-white text-tomato-deep`}>Sign up</a>
        </>
      )}
    </nav>
  );
}
