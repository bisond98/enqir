import { useNavigate } from 'react-router-dom';
import enqirWordmark from '@/assets/enqir-wordmark.png';

// The Enqir wordmark used as the page heading on the policy/contact pages —
// clicking it takes the reader to the home page.
const LogoHomeLink = () => {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate('/')}
      aria-label="Go to home page"
      title="Go to home page"
      className="inline-flex items-center justify-center rounded-lg px-1 py-0.5 transition-opacity duration-200 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 active:opacity-80"
    >
      <img src={enqirWordmark} alt="Enqir.in" className="block h-7 w-auto sm:h-8" />
    </button>
  );
};

export default LogoHomeLink;
