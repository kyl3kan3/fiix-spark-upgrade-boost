
import React from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface TeamSetupActionsProps {
 isSubmitting: boolean;
}

export const TeamSetupActions: React.FC<TeamSetupActionsProps> = ({ isSubmitting }) => {
 const navigate = useNavigate();

 const handleSkip = () => {
 toast.info("You can invite team members later from the Team page");
 navigate("/dashboard");
 };

 return (
 <div className="mt-4 text-center">
 <Button
 variant="ghost"
 onClick={handleSkip}
 disabled={isSubmitting}
 className="h-auto min-h-10 whitespace-normal py-2 text-primary hover:bg-primary/5 text-sm"
 >
 Skip for now — invite later from Team page
 </Button>
 </div>
 );
};
