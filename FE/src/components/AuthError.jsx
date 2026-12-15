export default function AuthError({ id, message, children }) {
  return (
    <span className={message ? 'field-error visible' : 'field-error'} id={id} role="alert">
      {message}
      {children}
    </span>
  );
}
