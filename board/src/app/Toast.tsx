import { Link } from 'react-router';
import type { ToastMessage } from './useToast';
import './Toast.css';

interface Props {
  message: ToastMessage | null;
  /** Someone is pointing at the message or has tabbed to its link, so it should stay. */
  onHold: () => void;
  onRelease: () => void;
}

/** Says what just happened, such as "Referral logged". Screen readers hear it too. */
export function Toast({ message, onHold, onRelease }: Props) {
  return (
    <div
      className="toast"
      role="status"
      onPointerEnter={onHold}
      onPointerLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
    >
      {message && (
        <p>
          {message.text} {message.link && <Link to={message.link.to}>{message.link.label}</Link>}
        </p>
      )}
    </div>
  );
}
