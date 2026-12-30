import { Link } from 'react-router';
import type { ToastMessage } from './useToast';
import './Toast.css';

/** Says what just happened, such as "Referral logged". Screen readers hear it too. */
export function Toast({ message }: { message: ToastMessage | null }) {
  return (
    <div className="toast" role="status">
      {message && (
        <p>
          {message.text} {message.link && <Link to={message.link.to}>{message.link.label}</Link>}
        </p>
      )}
    </div>
  );
}
