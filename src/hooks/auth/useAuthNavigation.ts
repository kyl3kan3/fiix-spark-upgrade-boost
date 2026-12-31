
import { useLocation, useNavigate } from "react-router-dom";
import { useCallback } from "react";
import { oauthReturnPath } from "@/lib/oauth-return-path";

export function useAuthNavigation() {
 const navigate = useNavigate();
 const { search } = useLocation();

 const handleAuthSuccess = useCallback(() => {
 const next = new URLSearchParams(search).get("next");
 navigate(next ? oauthReturnPath(next) : "/dashboard", { replace: true });
 }, [navigate, search]);

 const redirectToAuth = useCallback(() => {
 navigate("/auth", { replace: true });
 }, [navigate]);

 const redirectToDashboard = useCallback(() => {
 navigate("/dashboard", { replace: true });
 }, [navigate]);

 return { 
 handleAuthSuccess,
 redirectToAuth,
 redirectToDashboard
 };
}
