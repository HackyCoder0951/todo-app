function FieldError({ id, children }) {
  if (!children) return null;
  return (
    <span id={id} className="field-error" role="alert">
      {children}
    </span>
  );
}

export default FieldError;
