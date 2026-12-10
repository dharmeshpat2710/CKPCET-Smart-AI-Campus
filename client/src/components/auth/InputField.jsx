import { FaEnvelope } from "react-icons/fa";

function InputField({ label, type, placeholder }) {
  return (
    <div className="mb-3">

      <label className="form-label fw-semibold">
        {label}
      </label>

      <div className="input-group">

        <span className="input-group-text">
          <FaEnvelope />
        </span>

        <input
          className="form-control"
          type={type}
          placeholder={placeholder}
        />

      </div>

    </div>
  );
}

export default InputField;