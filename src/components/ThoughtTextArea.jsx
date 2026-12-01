import "../css/ThoughtTextArea.css"

export default function ThoughtTextArea({ className, value, onChange, placeholder, ...rest }) {
  return (
    <textarea
      className={`thought-text-area ${className ?? ""}`}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      {...rest}
    />
  );
}
