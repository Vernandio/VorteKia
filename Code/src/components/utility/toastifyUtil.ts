import { toast, TypeOptions } from "react-toastify";

export const showToast = (message: string, type: TypeOptions = "success") => {
  toast(message, {
    type: type,
    position: "bottom-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: false,
    draggable: true,
  });
};
