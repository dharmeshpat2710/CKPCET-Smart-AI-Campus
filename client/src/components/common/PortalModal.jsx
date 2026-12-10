import "./PortalModal.css";
import { X, GraduationCap, UserCog, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

function PortalModal({ show, close }) {

  const navigate = useNavigate();

  if (!show) return null;

  return (

    <div className="portal-overlay">

      <div className="portal-modal">

        <button className="close-btn" onClick={close}>
          <X size={22}/>
        </button>

        <h2>Select Your Portal</h2>

        <p>Choose the portal you want to access.</p>

        <div className="portal-options">

          <button
  onClick={() =>
    navigate("/login", {
      state: { portal: "student" },
    })
  }
>
  Student Portal
</button>

          <button
  onClick={() =>
    navigate("/login", {
      state: { portal: "faculty" },
    })
  }
>
  Faculty Portal
</button>

          <button
  onClick={() =>
    navigate("/login", {
      state: { portal: "admin" },
    })
  }
>
  Admin Portal
</button>

        </div>

      </div>

    </div>

  );

}

export default PortalModal;