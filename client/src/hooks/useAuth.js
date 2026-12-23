import { useContext } from "react";
import { AuthContext } from "../context/authState";

export const useAuth = () => {
  return useContext(AuthContext);
};